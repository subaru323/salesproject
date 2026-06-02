from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from firebase_admin import firestore
from datetime import datetime, timezone

from ..auth import get_current_user
from ..models.post import CreatePostRequest, FreshnessRequest
from ..services.geo import haversine_km
from ..services.fcm import send_fcm_to_nearby_subscribers

router = APIRouter(prefix="/api/posts", tags=["posts"])


@router.post("")
async def create_post(
    body: CreatePostRequest,
    background_tasks: BackgroundTasks,
    user: dict = Depends(get_current_user),
):
    db = firestore.client()
    discounted_price = body.originalPrice * (1 - body.discountRate / 100)

    doc_data = {
        "userId": user["uid"],
        "storeName": body.storeName,
        "productName": body.productName,
        "originalPrice": body.originalPrice,
        "discountRate": body.discountRate,
        "discountedPrice": round(discounted_price, 0),
        "category": body.category,
        "location": firestore.GeoPoint(body.lat, body.lng),
        "expiresAt": body.expiresAt,
        "imageUrl": body.imageUrl,
        "createdAt": firestore.SERVER_TIMESTAMP,
        "freshness": {"alive": 0, "sold": 0},
    }

    ref = db.collection("sales_posts").document()
    ref.set(doc_data)

    background_tasks.add_task(
        send_fcm_to_nearby_subscribers,
        {
            "productName": body.productName,
            "storeName": body.storeName,
            "discountRate": body.discountRate,
        },
        body.category,
        body.lat,
        body.lng,
    )

    return {"postId": ref.id, "createdAt": datetime.now(timezone.utc).isoformat()}


@router.get("")
async def get_posts(
    lat: float,
    lng: float,
    radiusKm: float = 2.0,
    category: str = None,
):
    db = firestore.client()
    now = datetime.now(timezone.utc)

    query = db.collection("sales_posts")
    docs = query.stream()

    results = []
    for doc in docs:
        data = doc.to_dict()
        data["id"] = doc.id

        expires_at = data.get("expiresAt")
        if expires_at and hasattr(expires_at, "replace"):
            if expires_at.replace(tzinfo=timezone.utc) < now:
                continue
        elif expires_at and expires_at < now:
            continue

        if category and data.get("category") != category:
            continue

        loc = data.get("location")
        if not loc:
            continue

        dist = haversine_km(lat, lng, loc.latitude, loc.longitude)
        if dist > radiusKm:
            continue

        data["distanceKm"] = round(dist, 2)
        data["location"] = {"lat": loc.latitude, "lng": loc.longitude}

        expires = data.get("expiresAt")
        if expires and hasattr(expires, "isoformat"):
            data["expiresAt"] = expires.isoformat()
        created = data.get("createdAt")
        if created and hasattr(created, "isoformat"):
            data["createdAt"] = created.isoformat()

        results.append(data)

    results.sort(key=lambda x: x["distanceKm"])
    return results[:50]


@router.post("/{post_id}/freshness")
async def update_freshness(
    post_id: str,
    body: FreshnessRequest,
    user: dict = Depends(get_current_user),
):
    if body.type not in ("alive", "sold"):
        raise HTTPException(status_code=400, detail="type must be 'alive' or 'sold'")

    db = firestore.client()
    ref = db.collection("sales_posts").document(post_id)
    doc = ref.get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Post not found")

    ref.update({f"freshness.{body.type}": firestore.Increment(1)})

    updated = ref.get().to_dict()
    freshness = updated.get("freshness", {})

    if freshness.get("sold", 0) >= 3:
        ref.update({"expiresAt": datetime.now(timezone.utc)})

    return {"freshness": freshness}
