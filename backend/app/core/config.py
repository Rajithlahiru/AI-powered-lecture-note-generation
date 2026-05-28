import os
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    # Base Config
    PROJECT_NAME: str = "AI Lecture Notes Generator"
    
    # Database Settings
    # Reads DATABASE_URL from env, defaults to a local SQLite database for easy setup
    DATABASE_URL: str = Field(
        default="sqlite+aiosqlite:///./lecture_notes.db",
        validation_alias="DATABASE_URL"
    )
    
    # Security
    JWT_SECRET: str = Field(default="supersecretjwtkeychangeinproduction12345!", validation_alias="JWT_SECRET")
    JWT_ALGORITHM: str = Field(default="HS256", validation_alias="JWT_ALGORITHM")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=1440, validation_alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    
    # Gemini API
    GEMINI_API_KEY: str = Field(default="", validation_alias="GEMINI_API_KEY")
    
    # Upload Storage
    UPLOAD_DIR: str = Field(default="./uploads", validation_alias="UPLOAD_DIR")
    
    # Transcription Settings
    TRANSCRIPTION_MODEL: str = Field(default="base", validation_alias="TRANSCRIPTION_MODEL")
    USE_MOCK_TRANSCRIPTION: bool = Field(default=False, validation_alias="USE_MOCK_TRANSCRIPTION")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# Ensure Upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
