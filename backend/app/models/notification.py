from pydantic import BaseModel
from typing import List


class NotificationSubscribeRequest(BaseModel):
    categories: List[str]
    radiusKm: float
    fcmToken: str
