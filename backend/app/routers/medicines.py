from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.deps import require_chemist
from app.db.session import get_db
from app.models.medicine import Medicine, MedicineType
from app.models.user import User
from app.schemas.medicine import MedicineCreateRequest, MedicineOut

router = APIRouter(prefix="/medicines", tags=["Medicines"])


@router.get("", response_model=list[MedicineOut])
def list_medicines(
    q: str | None = Query(default=None, max_length=120),
    medicine_type: MedicineType | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    stmt = select(Medicine)

    if medicine_type is not None:
        stmt = stmt.where(Medicine.medicine_type == medicine_type)

    cleaned_q = q.strip() if q else ""
    if cleaned_q:
        sim = func.similarity(Medicine.name, cleaned_q)
        stmt = stmt.where(
            or_(
                Medicine.name.ilike(f"%{cleaned_q}%"),
                Medicine.strength.ilike(f"%{cleaned_q}%"),
                Medicine.name.bool_op("%")(cleaned_q),
            )
        ).order_by(sim.desc(), Medicine.name.asc(), Medicine.strength.asc())
    else:
        stmt = stmt.order_by(Medicine.name.asc(), Medicine.strength.asc())

    stmt = stmt.limit(limit)
    rows = db.scalars(stmt).all()
    return [MedicineOut.model_validate(m) for m in rows]


@router.post("", response_model=MedicineOut, status_code=status.HTTP_201_CREATED)
def create_medicine(
    payload: MedicineCreateRequest,
    current_user: User = Depends(require_chemist),
    db: Session = Depends(get_db),
):
    name = " ".join(payload.name.split())
    strength = " ".join(payload.strength.split())

    existing = db.scalar(
        select(Medicine).where(
            func.lower(Medicine.name) == name.lower(),
            func.lower(Medicine.strength) == strength.lower(),
            Medicine.medicine_type == payload.medicine_type,
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Medicine '{existing.name} {existing.strength} ({existing.medicine_type.value})' already exists.",
        )

    medicine = Medicine(
        name=name,
        strength=strength,
        medicine_type=payload.medicine_type,
        created_by_user_id=current_user.id,
    )
    db.add(medicine)
    db.commit()
    db.refresh(medicine)
    return MedicineOut.model_validate(medicine)
