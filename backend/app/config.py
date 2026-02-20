"""Application configuration and environment variables."""

import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # API Configuration
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    debug: bool = False
    log_level: str = "INFO"

    # CORS
    cors_origins: str = "http://localhost:5173"

    # Google Gemini AI
    google_gen_ai_key: str

    # SerpApi
    serpapi_key: str = ""

    # Supabase
    supabase_url: str
    supabase_service_key: str

    # Image Processing
    max_image_dimension: int = 1024
    max_upload_size_mb: int = 10

    model_config = SettingsConfigDict(
        env_file=(".env", ".env.local"),  # .env.local takes priority
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",  # Ignore extra fields in .env files
    )

    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins from comma-separated string if needed."""
        if isinstance(self.cors_origins, str):
            return [origin.strip() for origin in self.cors_origins.split(",")]
        return self.cors_origins


# Global settings instance
settings = Settings()