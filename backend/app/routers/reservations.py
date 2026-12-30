from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.deps import require_chemist, require_customer
from app.db.session import get_db
from app.models.reservation import ReservationStatus
from app.models.user import User
from app.schemas.reservation import ReservationCreateRequest, ReservationOut
from app.services.reservation import (
    cancel_reservation_by_customer,
    create_reservation,
    list_customer_reservations,
    list_shop_reservations,
    transition_reservation_by_chemist,
)

router = APIRouter(prefix="/reservations", tags=["Reservations"])


# ---- Customer endpoints ----


@router.post("", response_model=ReservationOut, status_code=status.HTTP_201_CREATED)
def create_order_request(
    payload: ReservationCreateRequest,
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db),
):
    return create_reservation(db, current_user, payload)


@router.get("/me", response_model=list[ReservationOut])
def get_my_orders(
    status_filter: ReservationStatus | None = Query(default=None, alias="status"),
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db),
):
    return list_customer_reservations(db, current_user, status_filter)


@router.post("/{reservation_id}/cancel", response_model=ReservationOut)
def cancel_my_order(
    reservation_id: int,
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db),
):
    return cancel_reservation_by_customer(db, current_user, reservation_id)


# ---- Chemist endpoints ----


@router.get("/shop", response_model=list[ReservationOut])
def get_shop_orders(
    status_filter: ReservationStatus | None = Query(default=None, alias="status"),
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    return list_shop_reservations(db, current_user, status_filter)


@router.post("/{reservation_id}/accept", response_model=ReservationOut)
def accept_order(
    reservation_id: int,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    return transition_reservation_by_chemist(
        db, current_user, reservation_id, ReservationStatus.ACCEPTED
    )


@router.post("/{reservation_id}/reject", response_model=ReservationOut)
def reject_order(
    reservation_id: int,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    return transition_reservation_by_chemist(
        db, current_user, reservation_id, ReservationStatus.REJECTED
    )


@router.post("/{reservation_id}/collect", response_model=ReservationOut)
def mark_order_collected(
    reservation_id: int,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    return transition_reservation_by_chemist(
        db, current_user, reservation_id, ReservationStatus.COLLECTED
    )


@router.post("/{reservation_id}/no-show", response_model=ReservationOut)
def release_no_show_hold(
    reservation_id: int,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    return transition_reservation_by_chemist(
        db, current_user, reservation_id, ReservationStatus.NO_SHOW
    )
