class Settings:
    PROJECT_NAME: str = "Auth Project"
    SECRET_KEY: str = "super_secret_key_123"
    ALGORITHM: str = "HS256"
    DATABASE_URL: str = "sqlite:///./users.db"

settings = Settings()
