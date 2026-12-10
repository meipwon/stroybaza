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
    message: str = Field(min_length=10, max_length=2000)


class CartAddIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=999)


class CartUpdateIn(BaseModel):
    quantity: int = Field(ge=1, le=999)

class OrderCheckoutIn(BaseModel):
    method: Literal["pickup", "delivery"]
    address: str = Field(default="", max_length=250)
