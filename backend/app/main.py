"""
ChatRoast AI — FastAPI backend entry point.
Privacy-first: all chat data lives in RAM only, never written to disk.
"""
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.api import (
    upload, dashboard, analytics, participants,
    roasts, awards, insights, timeline, search, export, health, settings as settings_api,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="ChatRoast AI",
    description=(
        "Analyse WhatsApp chats with AI-powered roasts, awards, and analytics. "
        "Privacy-first: data lives in RAM only, never written to disk."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all route handlers
app.include_router(health.router)
app.include_router(upload.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(participants.router, prefix="/api")
app.include_router(roasts.router, prefix="/api")
app.include_router(awards.router, prefix="/api")
app.include_router(insights.router, prefix="/api")
app.include_router(timeline.router, prefix="/api")
app.include_router(search.router, prefix="/api")
app.include_router(export.router, prefix="/api")
app.include_router(settings_api.router, prefix="/api")

# Serve exported PDFs as static files
os.makedirs(settings.export_dir, exist_ok=True)
app.mount("/exports", StaticFiles(directory=settings.export_dir), name="exports")


@app.on_event("startup")
async def startup():
    logger.info("ChatRoast AI backend starting (in-memory mode — no database).")
    logger.info(f"AI model: {settings.openai_model} via {settings.openai_base_url}")
    ai_key = settings.openai_api_key
    if not ai_key or ai_key == "your_openai_api_key_here":
        logger.warning(
            "⚠️  OPENAI_API_KEY is not set! AI features (roasts, awards, insights) will "
            "return placeholder text. Set it in backend/.env to enable AI."
        )
    else:
        logger.info("AI key detected — AI features enabled.")


@app.on_event("shutdown")
async def shutdown():
    logger.info("ChatRoast AI backend shutting down. All session data cleared from memory.")
