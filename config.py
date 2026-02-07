import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME = "iCMMS"
    VERSION = "1.0.0"
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
    DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres123@localhost:5432/icmms")
    DEBUG = os.getenv("DEBUG", "True") == "True"

settings = Settings()