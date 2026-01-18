from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration sourced from environment variables."""

    app_env: Literal["local", "dev", "prod"] = "local"
    database_url: str = "sqlite:///./issuehub.db"
    secret_key: str = "change-me"
    access_token_expire_minutes: int = 60

    model_config = SettingsConfigDict(env_prefix="", extra="ignore", env_file="../.env", env_file_encoding="utf-8")

    # Explicit env var bindings
    APP_ENV: str | None = None
    DATABASE_URL: str | None = None
    SECRET_KEY: str | None = None
    ACCESS_TOKEN_EXPIRE_MINUTES: int | None = None

    def __init__(self, **values):
        super().__init__(**values)
        # Normalize explicit env vars when present
        if self.APP_ENV:
            self.app_env = self.APP_ENV
        if self.DATABASE_URL:
            self.database_url = self.DATABASE_URL
        if self.SECRET_KEY:
            self.secret_key = self.SECRET_KEY
        if self.ACCESS_TOKEN_EXPIRE_MINUTES:
            self.access_token_expire_minutes = self.ACCESS_TOKEN_EXPIRE_MINUTES


@lru_cache
def get_settings() -> Settings:
    return Settings()
