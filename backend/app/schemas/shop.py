from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.medicine import MedicineType


class ShopCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    address: str | None = Field(default=None, max_length=500)
    phone: str | None = Field(default=None, max_length=20)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class ShopUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    address: str | None = Field(default=None, max_length=500)
    phone: str | None = Field(default=None, max_length=20)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)

    @model_validator(mode="after")
    def validate_coordinates(self):
        fields = self.model_fields_set
        has_lat = "latitude" in fields
        has_lng = "longitude" in fields
        if has_lat != has_lng:
            raise ValueError("Provide both latitude and longitude together.")
        if has_lat and (self.latitude is None or self.longitude is None):
            raise ValueError("latitude and longitude cannot be null.")
        return self


class ShopOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chemist_id: int
    name: str
    address: str | None = None
    phone: str | None = None
    latitude: float
    longitude: float
    created_at: datetime
    updated_at: datetime


class NearbyShopOut(BaseModel):
    id: int
    name: str
    address: str | None = None
    phone: str | None = None
    latitude: float
    longitude: float
    distance_km: float
    in_stock_count: int


class MedicineMatchOut(BaseModel):
    medicine_id: int
    name: str
    strength: str
    medicine_type: MedicineType
    available_quantity: int
    last_updated: datetime
    similarity: float


class ShopSearchResultOut(BaseModel):
    id: int
    name: str
    address: str | None = None
    phone: str | None = None
    latitude: float
    longitude: float
    distance_km: float
    matches: list[MedicineMatchOut]


class ShopPublicInventoryItemOut(BaseModel):
    medicine_id: int
    name: str
    strength: str
    medicine_type: MedicineType
    available_quantity: int
    last_updated: datetime


class ShopDetailOut(BaseModel):
    id: int
    name: str
    address: str | None = None
    phone: str | None = None
    latitude: float
    longitude: float
    distance_km: float | None = None
    inventory: list[ShopPublicInventoryItemOut]
