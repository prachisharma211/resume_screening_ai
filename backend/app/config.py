"""
Central application configuration.
Loads values from the .env file (see .env.example for all options).
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./resume_screening.db"

    SECRET_KEY: str = "insecure-dev-key-change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    FRONTEND_ORIGIN: str = "http://localhost:5173"

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_MB: int = 5

    SHORTLIST_THRESHOLD: float = 65
    REVIEW_THRESHOLD: float = 40

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
