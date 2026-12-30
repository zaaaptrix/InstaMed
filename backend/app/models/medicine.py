from datetime import datetime
from enum import Enum as PyEnum

from sqlalchemy import (
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class MedicineType(str, PyEnum):
    TABLET = "tablet"
    SYRUP = "syrup"
    CREAM = "cream"
    GEL = "gel"
    SERUM = "serum"
    CAPSULE = "capsule"
    DROPS = "drops"
    INJECTION = "injection"
    INHALER = "inhaler"
    OINTMENT = "ointment"


class Medicine(Base):
    __tablename__ = "medicines"
    __table_args__ = (
        UniqueConstraint(
            "name",
            "strength",
            "medicine_type",
            name="uq_medicine_name_strength_type",
        ),
        Index(
            "ix_medicines_name_trgm",
            "name",
            postgresql_using="gin",
            postgresql_ops={"name": "gin_trgm_ops"},
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    strength: Mapped[str] = mapped_column(String(80), nullable=False)
    medicine_type: Mapped[MedicineType] = mapped_column(
        Enum(
            MedicineType,
            name="medicine_type",
            native_enum=False,
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        index=True,
    )
    created_by_user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    inventory_items = relationship("ShopInventory", back_populates="medicine")
