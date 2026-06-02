import os
import json
from fastapi import APIRouter, UploadFile, File, Depends
import google.generativeai as genai

from ..auth import get_current_user

router = APIRouter(prefix="/api/ocr", tags=["ocr"])


@router.post("")
async def ocr_price_tag(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
    model = genai.GenerativeModel("gemini-2.0-flash-exp")

    image_bytes = await file.read()
    image_part = {"mime_type": file.content_type or "image/jpeg", "data": image_bytes}

    prompt = (
        "この値札から商品名・元値・割引後価格・割引率を抽出してください。"
        "JSON形式で返してください。キーは productName, originalPrice, discountedPrice, discountRate とします。"
        "値が読み取れない場合はnullにしてください。"
    )

    try:
        response = model.generate_content([prompt, image_part])
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except Exception:
        return {}
