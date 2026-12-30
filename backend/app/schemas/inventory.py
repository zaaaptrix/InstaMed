from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.medicine import MedicineOut


class InventoryCreateRequest(BaseModel):
    medicine_id: int = Field(..., ge=1)
    stock_quantity: int = Field(..., ge=0)


class InventoryUpdateRequest(BaseModel):
    stock_quantity: int = Field(..., ge=0)


class InventoryItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    shop_id: int
    medicine_id: int
    medicine: MedicineOut
    stock_quantity: int
    reserved_quantity: int
    available_quantity: int
    last_updated: datetime
