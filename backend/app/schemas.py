from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime
from typing import Optional

class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    role: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class RequestIn(BaseModel):
    title: str = Field(min_length=4, max_length=140)
    category: str = Field(min_length=2, max_length=60)
    description: str = Field(min_length=10, max_length=2000)
    city: str = Field(min_length=2, max_length=100)
    quantity: int = Field(ge=1, le=1000)

class RequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    title: str
    category: str
    description: str
    city: str
    quantity: int
    priority: str
    ai_reason: str
    status: str
    created_at: datetime

class StatusIn(BaseModel):
    status: str

class DonationIn(BaseModel):
    item_name: str = Field(min_length=2, max_length=140)
    category: str = Field(min_length=2, max_length=60)
    quantity: int = Field(ge=1, le=1000)
    city: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=1000)
    image_url: Optional[str] = ""

class DonationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    item_name: str
    category: str
    quantity: int
    city: str
    description: str
    image_url: str
    status: str
    created_at: datetime
