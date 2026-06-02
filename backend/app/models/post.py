from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class CreatePostRequest(BaseModel):
    storeName: str
    productName: str
    originalPrice: float
    discountRate: int  # 0-100
    lat: float
    lng: float
    category: str
    expiresAt: datetime
    imageUrl: Optional[str] = None


class FreshnessRequest(BaseModel):
    type: str  # "alive" | "sold"
