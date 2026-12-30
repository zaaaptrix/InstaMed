from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.medicine import MedicineType


class MedicineCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    strength: str = Field(..., min_length=1, max_length=80)
    medicine_type: MedicineType


class MedicineOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    strength: str
    medicine_type: MedicineType
    created_by_user_id: int | None = None
    created_at: datetime
