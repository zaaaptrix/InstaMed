from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.inventory import ShopInventory
from app.models.reservation import Reservation, ReservationItem, ReservationStatus
from app.models.shop import Shop
from app.models.user import User
from app.schemas.reservation import ReservationCreateRequest


def _load_reservation_full(db: Session, reservation_id: int) -> Reservation:
    return (
        db.scalars(
            select(Reservation)
            .options(
                joinedload(Reservation.shop),
                joinedload(Reservation.customer),
                joinedload(Reservation.items).joinedload(ReservationItem.medicine),
            )
            .where(Reservation.id == reservation_id)
        )
        .unique()
        .one()
    )


def serialize_reservation(res: Reservation) -> dict:
    return {
        "id": res.id,
        "status": res.status,
        "shop": {
            "id": res.shop.id,
            "name": res.shop.name,
            "phone": res.shop.phone,
            "address": res.shop.address,
            "latitude": res.shop.latitude,
            "longitude": res.shop.longitude,
        },
        "customer": {
            "id": res.customer.id,
            "name": res.customer.name,
            "phone": res.customer.phone,
            "email": res.customer.email,
        },
        "items": [
            {
                "id": item.id,
                "medicine_id": item.medicine_id,
                "name": item.medicine.name,
                "strength": item.medicine.strength,
                "medicine_type": item.medicine.medicine_type,
                "quantity": item.quantity,
            }
            for item in sorted(res.items, key=lambda i: i.medicine.name.lower())
        ],
        "created_at": res.created_at,
        "updated_at": res.updated_at,
    }


def _get_locked_inventory_map(
    db: Session, shop_id: int, medicine_ids: list[int]
) -> dict[int, ShopInventory]:
    # Sort IDs before FOR UPDATE to avoid deadlocks on concurrent multi-item orders.
    sorted_ids = sorted(medicine_ids)
    rows = db.scalars(
        select(ShopInventory)
        .options(selectinload(ShopInventory.medicine))
        .where(
            ShopInventory.shop_id == shop_id,
            ShopInventory.medicine_id.in_(sorted_ids),
        )
        .order_by(ShopInventory.medicine_id.asc())
        .with_for_update()
    ).all()
    return {row.medicine_id: row for row in rows}


def _get_chemist_shop(db: Session, chemist: User) -> Shop:
    shop = db.scalar(select(Shop).where(Shop.chemist_id == chemist.id))
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Please set up your shop profile first.",
        )
    return shop


def create_reservation(
    db: Session, customer: User, payload: ReservationCreateRequest
) -> dict:
    shop = db.get(Shop, payload.shop_id)
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medical store not found.",
        )

    med_ids = [item.medicine_id for item in payload.items]
    inv_rows = (
        db.scalars(
            select(ShopInventory)
            .options(joinedload(ShopInventory.medicine))
            .where(
                ShopInventory.shop_id == shop.id,
                ShopInventory.medicine_id.in_(med_ids),
            )
        )
        .unique()
        .all()
    )
    inv_map = {row.medicine_id: row for row in inv_rows}

    for req_item in payload.items:
        inv = inv_map.get(req_item.medicine_id)
        if inv is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Medicine ID {req_item.medicine_id} is not carried by {shop.name}.",
            )
        available = inv.stock_quantity - inv.reserved_quantity
        if req_item.quantity > available:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Only {available} unit(s) of {inv.medicine.name} "
                    f"{inv.medicine.strength} are currently available."
                ),
            )

    reservation = Reservation(
        customer_id=customer.id,
        shop_id=shop.id,
        status=ReservationStatus.PENDING,
        items=[
            ReservationItem(
                medicine_id=req_item.medicine_id,
                quantity=req_item.quantity,
            )
            for req_item in payload.items
        ],
    )
    db.add(reservation)
    db.commit()
    return serialize_reservation(_load_reservation_full(db, reservation.id))


def list_customer_reservations(
    db: Session, customer: User, status_filter: ReservationStatus | None = None
) -> list[dict]:
    stmt = (
        select(Reservation)
        .options(
            joinedload(Reservation.shop),
            joinedload(Reservation.customer),
            joinedload(Reservation.items).joinedload(ReservationItem.medicine),
        )
        .where(Reservation.customer_id == customer.id)
    )
    if status_filter is not None:
        stmt = stmt.where(Reservation.status == status_filter)
    stmt = stmt.order_by(Reservation.created_at.desc(), Reservation.id.desc())
    rows = db.scalars(stmt).unique().all()
    return [serialize_reservation(r) for r in rows]


def list_shop_reservations(
    db: Session, chemist: User, status_filter: ReservationStatus | None = None
) -> list[dict]:
    shop = _get_chemist_shop(db, chemist)
    stmt = (
        select(Reservation)
        .options(
            joinedload(Reservation.shop),
            joinedload(Reservation.customer),
            joinedload(Reservation.items).joinedload(ReservationItem.medicine),
        )
        .where(Reservation.shop_id == shop.id)
    )
    if status_filter is not None:
        stmt = stmt.where(Reservation.status == status_filter)
    stmt = stmt.order_by(Reservation.created_at.desc(), Reservation.id.desc())
    rows = db.scalars(stmt).unique().all()
    return [serialize_reservation(r) for r in rows]


def cancel_reservation_by_customer(
    db: Session, customer: User, reservation_id: int
) -> dict:
    res = db.scalar(
        select(Reservation)
        .where(
            Reservation.id == reservation_id,
            Reservation.customer_id == customer.id,
        )
        .with_for_update()
    )
    if res is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order request not found.",
        )
    if res.status != ReservationStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot cancel an order that is already '{res.status.value}'.",
        )

    res.status = ReservationStatus.CANCELLED
    db.commit()
    return serialize_reservation(_load_reservation_full(db, res.id))


def transition_reservation_by_chemist(
    db: Session,
    chemist: User,
    reservation_id: int,
    target_status: ReservationStatus,
) -> dict:
    shop = _get_chemist_shop(db, chemist)

    res = db.scalar(
        select(Reservation)
        .where(Reservation.id == reservation_id, Reservation.shop_id == shop.id)
        .with_for_update()
    )
    if res is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order request not found for your shop.",
        )

    items = db.scalars(
        select(ReservationItem).where(ReservationItem.reservation_id == res.id)
    ).all()
    med_ids = [i.medicine_id for i in items]
    now = datetime.now(timezone.utc)

    if target_status == ReservationStatus.ACCEPTED:
        if res.status != ReservationStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Only pending orders can be accepted (current: '{res.status.value}').",
            )
        inv_map = _get_locked_inventory_map(db, shop.id, med_ids)
        for item in items:
            inv = inv_map.get(item.medicine_id)
            if inv is None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="One of the requested medicines is no longer in your inventory.",
                )
            available = inv.stock_quantity - inv.reserved_quantity
            if item.quantity > available:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"Insufficient available stock for {inv.medicine.name} "
                        f"{inv.medicine.strength}: requested {item.quantity}, "
                        f"available {available}."
                    ),
                )
        # Soft hold: shelf stock_quantity stays intact, reserved_quantity increases!
        for item in items:
            inv = inv_map[item.medicine_id]
            inv.reserved_quantity += item.quantity
            inv.last_updated = now

    elif target_status == ReservationStatus.REJECTED:
        if res.status != ReservationStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Only pending orders can be rejected (current: '{res.status.value}').",
            )

    elif target_status == ReservationStatus.COLLECTED:
        if res.status != ReservationStatus.ACCEPTED:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Only accepted orders can be marked collected (current: '{res.status.value}').",
            )
        inv_map = _get_locked_inventory_map(db, shop.id, med_ids)
        # Handover complete: permanently deduct both shelf stock and reserved hold.
        for item in items:
            inv = inv_map[item.medicine_id]
            inv.stock_quantity -= item.quantity
            inv.reserved_quantity -= item.quantity
            inv.last_updated = now

    elif target_status == ReservationStatus.NO_SHOW:
        if res.status != ReservationStatus.ACCEPTED:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Only accepted orders can be released as no-show (current: '{res.status.value}').",
            )
        inv_map = _get_locked_inventory_map(db, shop.id, med_ids)
        # Customer never arrived: release reserved hold, leave physical shelf stock intact.
        for item in items:
            inv = inv_map[item.medicine_id]
            inv.reserved_quantity -= item.quantity
            inv.last_updated = now

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported status transition.",
        )

    res.status = target_status
    db.commit()
    return serialize_reservation(_load_reservation_full(db, res.id))
