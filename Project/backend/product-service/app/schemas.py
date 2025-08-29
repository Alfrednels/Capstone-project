from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class ProductIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    price: float = Field(..., gt=0)
    stock: int = Field(..., ge=0)
    category: Optional[str] = Field(None, max_length=50)
    brand: Optional[str] = Field(None, max_length=50)
    image: Optional[str] = Field(None, max_length=500)

class ProductOut(ProductIn):
    id: int
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True