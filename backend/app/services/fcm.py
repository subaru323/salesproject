import asyncio
from firebase_admin import messaging, firestore
from .geo import haversine_km


async def send_fcm_to_nearby_subscribers(
    post_data: dict,
    category: str,
    lat: float,
    lng: float,
):
    loop = asyncio.get_event_loop()
    await loop.run_in_executor(None, _send_sync, post_data, category, lat, lng)


def _send_sync(post_data: dict, category: str, lat: float, lng: float):
    db = firestore.client()
    subs = db.collection("notifications").stream()

    for sub in subs:
        data = sub.to_dict()
        if category not in data.get("categories", []):
            continue

        sub_lat = data.get("lat")
        sub_lng = data.get("lng")
        radius = data.get("radiusKm", 2)
        fcm_token = data.get("fcmToken")

        if not fcm_token or sub_lat is None or sub_lng is None:
            continue

        dist = haversine_km(lat, lng, sub_lat, sub_lng)
        if dist > radius:
            continue

        message = messaging.Message(
            notification=messaging.Notification(
                title=f"セール情報: {post_data.get('productName')}",
                body=f"{post_data.get('storeName')} - {post_data.get('discountRate')}%OFF",
            ),
            token=fcm_token,
        )
        try:
            messaging.send(message)
        except Exception:
            pass
