from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.deps import require_chemist
from app.db.session import get_db
from app.models.inventory import ShopInventory
from app.models.medicine import Medicine
from app.models.shop import Shop
from app.models.user import User
from app.schemas.inventory import (
    InventoryCreateRequest,
    InventoryItemOut,
    InventoryUpdateRequest,
)

router = APIRouter(prefix="/inventory", tags=["Inventory"])


def _get_chemist_shop(db: Session, user: User) -> Shop:
    shop = db.scalar(select(Shop).where(Shop.chemist_id == user.id))
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Please create your shop profile before managing inventory.",
        )
    return shop


def _get_owned_item(db: Session, shop_id: int, item_id: int) -> ShopInventory:
    item = db.scalar(
        select(ShopInventory)
        .options(joinedload(ShopInventory.medicine))
        .where(ShopInventory.id == item_id, ShopInventory.shop_id == shop_id)
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found in your shop.",
        )
    return item


@router.get("/me", response_model=list[InventoryItemOut])
def list_my_inventory(
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    shop = _get_chemist_shop(db, current_user)
    rows = (
        db.scalars(
            select(ShopInventory)
            .join(ShopInventory.medicine)
            .options(joinedload(ShopInventory.medicine))
            .where(ShopInventory.shop_id == shop.id)
            .order_by(Medicine.name.asc(), Medicine.strength.asc())
        )
        .unique()
        .all()
    )
    return [InventoryItemOut.model_validate(item) for item in rows]


@router.post(
    "/me", response_model=InventoryItemOut, status_code=status.HTTP_201_CREATED
)
def add_inventory_item(
    payload: InventoryCreateRequest,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    shop = _get_chemist_shop(db, current_user)

    medicine = db.get(Medicine, payload.medicine_id)
    if medicine is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medicine not found.",
        )

    existing = db.scalar(
        select(ShopInventory).where(
            ShopInventory.shop_id == shop.id,
            ShopInventory.medicine_id == payload.medicine_id,
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This medicine is already in your inventory. Update its stock instead.",
        )

    item = ShopInventory(
        shop_id=shop.id,
        medicine_id=payload.medicine_id,
        stock_quantity=payload.stock_quantity,
        reserved_quantity=0,
    )
    db.add(item)
    db.commit()
    item = _get_owned_item(db, shop.id, item.id)
    return InventoryItemOut.model_validate(item)


@router.patch("/me/{item_id}", response_model=InventoryItemOut)
def update_inventory_item(
    item_id: int,
    payload: InventoryUpdateRequest,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    shop = _get_chemist_shop(db, current_user)
    item = _get_owned_item(db, shop.id, item_id)

    if payload.stock_quantity < item.reserved_quantity:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot reduce stock below {item.reserved_quantity} unit(s) "
                "currently reserved by accepted orders."
            ),
        )

    item.stock_quantity = payload.stock_quantity
    db.add(item)
    db.commit()
    db.refresh(item)
    return InventoryItemOut.model_validate(item)


@router.delete("/me/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_inventory_item(
    item_id: int,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    shop = _get_chemist_shop(db, current_user)
    item = _get_owned_item(db, shop.id, item_id)

    if item.reserved_quantity > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot remove this medicine while {item.reserved_quantity} unit(s) "
                "are reserved by accepted orders."
            ),
        )

    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
