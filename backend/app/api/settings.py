"""
Settings endpoint — allows updating the AI API key at runtime.
The key is stored in memory only (never written to .env).
Users can set it from the frontend without restarting the server.
"""
import logging
from fastapi import APIRouter
from pydantic import BaseModel
from app.config import settings
from app.ai import ai_service

router = APIRouter()
logger = logging.getLogger(__name__)


class APIKeyRequest(BaseModel):
    api_key: str
    base_url: str = "https://api.openai.com/v1"
    model: str = "gpt-4o-mini"


@router.get("/settings/status")
def get_settings_status():
    """Check if AI is configured."""
    key = settings.openai_api_key
    has_key = bool(key and key != "your_openai_api_key_here")
    return {
        "ai_configured": has_key,
        "model": settings.openai_model,
        "base_url": settings.openai_base_url,
        "key_preview": f"{key[:8]}..." if has_key and len(key) > 8 else None,
    }


@router.post("/settings/apikey")
def update_api_key(req: APIKeyRequest):
    """Update the AI API key at runtime (in memory, not persisted to .env)."""
    if not req.api_key.strip():
        return {"success": False, "message": "API key cannot be empty."}

    # Update the live settings object
    settings.openai_api_key = req.api_key.strip()
    settings.openai_base_url = req.base_url.strip()
    settings.openai_model = req.model.strip()

    # Reinitialise the OpenAI client with new credentials
    ai_service.reinit_client(
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
    )

    logger.info(f"AI key updated at runtime. Model: {settings.openai_model}")
    return {
        "success": True,
        "message": f"AI configured! Using {settings.openai_model}.",
        "model": settings.openai_model,
    }
