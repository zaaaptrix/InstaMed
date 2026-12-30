from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import require_chemist
from app.db.session import get_db
from app.models.medicine import MedicineType
from app.models.shop import Shop
from app.models.user import User
from app.schemas.shop import (
    NearbyShopOut,
    ShopCreateRequest,
    ShopDetailOut,
    ShopOut,
    ShopSearchResultOut,
    ShopUpdateRequest,
)
from app.services.geo import make_geography_point
from app.services.search import (
    SortOption,
    find_nearby_shops,
    get_public_shop_detail,
    search_medicines_nearby,
)

router = APIRouter(prefix="/shops", tags=["Shops"])


# ---- Chemist's own shop management (must stay ABOVE /{shop_id}) ----


@router.get("/me", response_model=ShopOut)
def get_my_shop(
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    shop = db.scalar(select(Shop).where(Shop.chemist_id == current_user.id))
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shop profile not set up yet.",
        )
    return ShopOut.model_validate(shop)


@router.post("/me", response_model=ShopOut, status_code=status.HTTP_201_CREATED)
def create_my_shop(
    payload: ShopCreateRequest,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    existing = db.scalar(select(Shop).where(Shop.chemist_id == current_user.id))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Shop profile already exists. Use PATCH /shops/me to update it.",
        )

    shop = Shop(
        chemist_id=current_user.id,
        name=payload.name.strip(),
        address=payload.address.strip() if payload.address else None,
        phone=payload.phone.strip() if payload.phone else None,
        latitude=payload.latitude,
        longitude=payload.longitude,
        location=make_geography_point(payload.latitude, payload.longitude),
    )
    db.add(shop)
    db.commit()
    db.refresh(shop)
    return ShopOut.model_validate(shop)


@router.patch("/me", response_model=ShopOut)
def update_my_shop(
    payload: ShopUpdateRequest,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    shop = db.scalar(select(Shop).where(Shop.chemist_id == current_user.id))
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shop profile not found. Create it first with POST /shops/me.",
        )

    fields = payload.model_fields_set

    if "name" in fields:
        if payload.name is None or len(payload.name.strip()) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Shop name must be at least 2 characters.",
            )
        shop.name = payload.name.strip()

    if "address" in fields:
        shop.address = payload.address.strip() if payload.address else None

    if "phone" in fields:
        shop.phone = payload.phone.strip() if payload.phone else None

    if "latitude" in fields and "longitude" in fields:
        shop.latitude = payload.latitude
        shop.longitude = payload.longitude
        shop.location = make_geography_point(payload.latitude, payload.longitude)

    db.add(shop)
    db.commit()
    db.refresh(shop)
    return ShopOut.model_validate(shop)


# ---- Public guest-accessible discovery & search ----


@router.get("/nearby", response_model=list[NearbyShopOut])
def list_nearby_shops(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    radius_km: float = Query(default=3.0, ge=0.5, le=50.0),
    db: Session = Depends(get_db),
):
    return find_nearby_shops(
        db, latitude=lat, longitude=lng, radius_km=radius_km
    )


@router.get("/search", response_model=list[ShopSearchResultOut])
def search_shops_by_medicine(
    q: str = Query(..., min_length=1, max_length=120),
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    radius_km: float = Query(default=3.0, ge=0.5, le=50.0),
    medicine_type: MedicineType | None = Query(default=None),
    include_out_of_stock: bool = Query(default=False),
    sort: SortOption = Query(default="distance"),
    db: Session = Depends(get_db),
):
    return search_medicines_nearby(
        db,
        query=q,
        latitude=lat,
        longitude=lng,
        radius_km=radius_km,
        medicine_type=medicine_type,
        include_out_of_stock=include_out_of_stock,
        sort=sort,
    )


@router.get("/{shop_id}", response_model=ShopDetailOut)
def get_shop_detail(
    shop_id: int,
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    include_out_of_stock: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    if (lat is None) != (lng is None):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide both lat and lng together, or omit both.",
        )

    detail = get_public_shop_detail(
        db,
        shop_id=shop_id,
        latitude=lat,
        longitude=lng,
        include_out_of_stock=include_out_of_stock,
    )
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shop not found.",
        )
    return detail
