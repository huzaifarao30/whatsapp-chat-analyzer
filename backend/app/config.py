"""
Application configuration using pydantic-settings.
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # OpenAI / LLM
    openai_api_key: str = "your_key_here"
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"

    # Database
    database_url: str = "sqlite:///./chatroast.db"

    # Security
    secret_key: str = "change_me_to_a_real_secret"

    # CORS
    cors_origins: str = "http://localhost:5173"

    # Upload
    max_upload_size_mb: int = 50
    upload_dir: str = "uploads"
    export_dir: str = "exports"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]


settings = Settings()
