from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/research_report"
    redis_url: str = "redis://localhost:6379/0"
    gemini_api_key: str = ""
    gemini_agent: str = "deep-research-pro-preview-12-2025"
    cors_origins: list[str] = ["http://localhost:5173"]
    report_model: str = "gemini-2.5-flash"
    polling_timeout_seconds: int = 1800

    model_config = {"env_file": ".env", "env_prefix": "RR_"}


settings = Settings()
