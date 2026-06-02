from fastapi import APIRouter, Depends
from firebase_admin import firestore

from ..auth import get_current_user
from ..models.notification import NotificationSubscribeRequest

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.post("/subscribe")
async def subscribe(
    body: NotificationSubscribeRequest,
    user: dict = Depends(get_current_user),
):
    db = firestore.client()
    db.collection("notifications").document(user["uid"]).set(
        {
            "userId": user["uid"],
            "categories": body.categories,
            "radiusKm": body.radiusKm,
            "fcmToken": body.fcmToken,
        }
    )
    return {"success": True}
