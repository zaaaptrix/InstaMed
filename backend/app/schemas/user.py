from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

from app.models.user import UserRole


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: UserRole
    name: str
    age: int | None = None
    email: EmailStr
    phone: str | None = None
    default_latitude: float | None = None
    default_longitude: float | None = None
    created_at: datetime


class UserUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    age: int | None = Field(default=None, ge=1, le=120)
    phone: str | None = Field(default=None, max_length=20)
    default_latitude: float | None = Field(default=None, ge=-90, le=90)
    default_longitude: float | None = Field(default=None, ge=-180, le=180)

    @model_validator(mode="after")
    def validate_location_pair(self):
        fields = self.model_fields_set
        has_lat = "default_latitude" in fields
        has_lng = "default_longitude" in fields
        if has_lat != has_lng:
            raise ValueError(
                "Provide both default_latitude and default_longitude together."
            )
        if has_lat and (
            (self.default_latitude is None) != (self.default_longitude is None)
        ):
            raise ValueError(
                "default_latitude and default_longitude must both be set or both be null."
            )
        return self


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=72)
    new_password: str = Field(..., min_length=8, max_length=72)
