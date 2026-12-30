import logging
from typing import Literal

from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from app.models.inventory import ShopInventory
from app.models.medicine import Medicine, MedicineType
from app.models.search_log import SearchLog
from app.models.shop import Shop
from app.services.geo import (
    distance_km_expr,
    round_coord_for_privacy,
    within_radius_expr,
)

logger = logging.getLogger(__name__)

SortOption = Literal["distance", "stock", "recent"]


def log_search_query(
    db: Session, query: str, latitude: float, longitude: float
) -> None:
    """Record anonymized search query and rounded location in search_logs."""
    cleaned = query.strip()[:200]
    if not cleaned:
        return
    try:
        db.add(
            SearchLog(
                query=cleaned,
                approx_latitude=round_coord_for_privacy(latitude),
                approx_longitude=round_coord_for_privacy(longitude),
            )
        )
        db.commit()
    except Exception as exc:
        db.rollback()
        logger.warning("Could not write search_log entry: %s", exc)


def find_nearby_shops(
    db: Session,
    *,
    latitude: float,
    longitude: float,
    radius_km: float,
) -> list[dict]:
    dist_km = distance_km_expr(Shop.location, latitude, longitude).label("distance_km")
    available_expr = ShopInventory.stock_quantity - ShopInventory.reserved_quantity
    in_stock_count = func.coalesce(
        func.sum(case((available_expr > 0, 1), else_=0)), 0
    ).label("in_stock_count")

    stmt = (
        select(Shop, dist_km, in_stock_count)
        .outerjoin(ShopInventory, ShopInventory.shop_id == Shop.id)
        .where(within_radius_expr(Shop.location, latitude, longitude, radius_km))
        .group_by(Shop.id)
        .order_by(dist_km.asc(), Shop.name.asc())
    )

    results = []
    for shop, distance, stock_items in db.execute(stmt).all():
        results.append(
            {
                "id": shop.id,
                "name": shop.name,
                "address": shop.address,
                "phone": shop.phone,
                "latitude": shop.latitude,
                "longitude": shop.longitude,
                "distance_km": round(float(distance), 2),
                "in_stock_count": int(stock_items),
            }
        )
    return results


def search_medicines_nearby(
    db: Session,
    *,
    query: str,
    latitude: float,
    longitude: float,
    radius_km: float,
    medicine_type: MedicineType | None = None,
    include_out_of_stock: bool = False,
    sort: SortOption = "distance",
) -> list[dict]:
    cleaned_q = query.strip()
    dist_km = distance_km_expr(Shop.location, latitude, longitude).label("distance_km")
    available_expr = (
        ShopInventory.stock_quantity - ShopInventory.reserved_quantity
    ).label("available_quantity")
    similarity_expr = func.similarity(Medicine.name, cleaned_q).label("similarity")

    stmt = (
        select(Shop, ShopInventory, Medicine, dist_km, available_expr, similarity_expr)
        .join(ShopInventory, ShopInventory.shop_id == Shop.id)
        .join(Medicine, Medicine.id == ShopInventory.medicine_id)
        .where(within_radius_expr(Shop.location, latitude, longitude, radius_km))
        .where(
            or_(
                Medicine.name.ilike(f"%{cleaned_q}%"),
                Medicine.strength.ilike(f"%{cleaned_q}%"),
                Medicine.name.bool_op("%")(cleaned_q),
            )
        )
    )

    if medicine_type is not None:
        stmt = stmt.where(Medicine.medicine_type == medicine_type)

    if not include_out_of_stock:
        stmt = stmt.where(available_expr > 0)

    stmt = stmt.order_by(dist_km.asc(), similarity_expr.desc(), Medicine.name.asc())

    grouped: dict[int, dict] = {}
    for shop, inv, med, distance, available_qty, sim in db.execute(stmt).all():
        if shop.id not in grouped:
            grouped[shop.id] = {
                "id": shop.id,
                "name": shop.name,
                "address": shop.address,
                "phone": shop.phone,
                "latitude": shop.latitude,
                "longitude": shop.longitude,
                "distance_km": round(float(distance), 2),
                "matches": [],
            }
        grouped[shop.id]["matches"].append(
            {
                "medicine_id": med.id,
                "name": med.name,
                "strength": med.strength,
                "medicine_type": med.medicine_type,
                "available_quantity": int(available_qty),
                "last_updated": inv.last_updated,
                "similarity": round(float(sim or 0.0), 2),
            }
        )

    shop_results = list(grouped.values())

    if sort == "stock":
        shop_results.sort(
            key=lambda s: (
                -max(m["available_quantity"] for m in s["matches"]),
                s["distance_km"],
            )
        )
    elif sort == "recent":
        shop_results.sort(
            key=lambda s: (
                -max(m["last_updated"].timestamp() for m in s["matches"]),
                s["distance_km"],
            )
        )
    else:
        shop_results.sort(
            key=lambda s: (
                s["distance_km"],
                -max(m["similarity"] for m in s["matches"]),
            )
        )

    log_search_query(db, cleaned_q, latitude, longitude)
    return shop_results


def get_public_shop_detail(
    db: Session,
    *,
    shop_id: int,
    latitude: float | None = None,
    longitude: float | None = None,
    include_out_of_stock: bool = False,
) -> dict | None:
    if latitude is not None and longitude is not None:
        dist_km = distance_km_expr(Shop.location, latitude, longitude).label(
            "distance_km"
        )
        row = db.execute(select(Shop, dist_km).where(Shop.id == shop_id)).first()
        if row is None:
            return None
        shop, distance = row
        computed_dist = round(float(distance), 2)
    else:
        shop = db.get(Shop, shop_id)
        if shop is None:
            return None
        computed_dist = None

    available_expr = (
        ShopInventory.stock_quantity - ShopInventory.reserved_quantity
    ).label("available_quantity")

    inv_stmt = (
        select(ShopInventory, Medicine, available_expr)
        .join(Medicine, Medicine.id == ShopInventory.medicine_id)
        .where(ShopInventory.shop_id == shop_id)
    )
    if not include_out_of_stock:
        inv_stmt = inv_stmt.where(available_expr > 0)

    inv_stmt = inv_stmt.order_by(Medicine.name.asc(), Medicine.strength.asc())

    inventory = [
        {
            "medicine_id": med.id,
            "name": med.name,
            "strength": med.strength,
            "medicine_type": med.medicine_type,
            "available_quantity": int(available_qty),
            "last_updated": inv.last_updated,
        }
        for inv, med, available_qty in db.execute(inv_stmt).all()
    ]

    return {
        "id": shop.id,
        "name": shop.name,
        "address": shop.address,
        "phone": shop.phone,
        "latitude": shop.latitude,
        "longitude": shop.longitude,
        "distance_km": computed_dist,
        "inventory": inventory,
    }
