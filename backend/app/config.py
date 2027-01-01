from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_ENV: str = "production"
    DATABASE_URL: str = "postgresql+psycopg://programadas_user:changeme@db:5432/programadas"

    JWT_SECRET_KEY: str = "dev-insecure-secret-change-in-env"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    CORS_ORIGINS: str = "https://programadas.decom.ufvjm.edu.br,http://localhost:8080,http://localhost:5173"

    ADMIN_1_NAME: str = ""
    ADMIN_1_EMAIL: str = ""
    ADMIN_1_PASSWORD: str = ""
    ADMIN_2_NAME: str = ""
    ADMIN_2_EMAIL: str = ""
    ADMIN_2_PASSWORD: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
