from decimal import Decimal
from pydantic import UUID4
from typing import Annotated
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterIn(BaseModel):
    email: EmailStr
    name: str = Field(min_length=2, max_length=60)
    password: str = Field(min_length=6, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class FeedbackIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=2, max_length=60)
    email: EmailStr
    website: str = ""
    message: str = Field(min_length=10, max_length=2000)


class CartAddIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=999)


class CartUpdateIn(BaseModel):
    quantity: int = Field(ge=1, le=999)

class OrderCheckoutIn(BaseModel):
    method: Literal["pickup", "delivery"]
    address: str = Field(default="", max_length=250)


class CartImportIn(BaseModel):
    import_id: UUID4
    items: dict[Annotated[str, Field(pattern=r"^[1-9][0-9]{0,14}$")],
                Annotated[int, Field(strict=True, ge=1, le=999)]] = Field(min_length=1, max_length=500)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=6, max_length=72)


class Calculation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    area: Decimal = Field(ge=1, le=1000, decimal_places=4)
    thickness: Decimal = Field(ge=Decimal("0.5"), le=5, decimal_places=4)
    bag_kg: Literal[30] = 30


class OrderStatus(BaseModel):
    status: Literal["completed", "cancelled"]
