import os
from dotenv import load_dotenv

load_dotenv()

from app.firebase_init import init_firebase

init_firebase()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import posts, ocr, notifications

app = FastAPI(title="SALESPOT API", version="1.0.0")

allowed_origins = [
    "http://localhost:5173",
    "https://localhost:5173",
]
vercel_url = os.getenv("VERCEL_URL")
if vercel_url:
    allowed_origins.append(f"https://{vercel_url}")

frontend_url = os.getenv("FRONTEND_URL")
if frontend_url:
    allowed_origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(posts.router)
app.include_router(ocr.router)
app.include_router(notifications.router)


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}
