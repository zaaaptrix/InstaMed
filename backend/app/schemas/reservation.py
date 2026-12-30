from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.medicine import MedicineType
from app.models.reservation import ReservationStatus


class ReservationItemCreate(BaseModel):
    medicine_id: int = Field(..., ge=1)
    quantity: int = Field(..., ge=1, le=500)


class ReservationCreateRequest(BaseModel):
    shop_id: int = Field(..., ge=1)
    items: list[ReservationItemCreate] = Field(..., min_length=1, max_length=50)

    @model_validator(mode="after")
    def no_duplicate_medicines(self):
        seen = set()
        for item in self.items:
            if item.medicine_id in seen:
                raise ValueError(
                    f"Duplicate medicine_id {item.medicine_id} in order request. Combine quantities instead."
                )
            seen.add(item.medicine_id)
        return self


class ReservationShopSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    phone: str | None = None
    address: str | None = None
    latitude: float
    longitude: float


class ReservationCustomerSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    phone: str | None = None
    email: str


class ReservationItemOut(BaseModel):
    id: int
    medicine_id: int
    name: str
    strength: str
    medicine_type: MedicineType
    quantity: int


class ReservationOut(BaseModel):
    id: int
    status: ReservationStatus
    shop: ReservationShopSummary
    customer: ReservationCustomerSummary
    items: list[ReservationItemOut]
    created_at: datetime
    updated_at: datetime
