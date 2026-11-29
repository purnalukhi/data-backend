import os
from pathlib import Path
try:
    from pydantic_settings import BaseSettings
except ImportError:
    BaseSettings = object
from dotenv import load_dotenv

# Base paths
BACKEND_DIR = Path(__file__).resolve().parent.parent
STORAGE_DIR = BACKEND_DIR / "storage"
UPLOADS_DIR = BACKEND_DIR / "uploads"
ARTIFACTS_DIR = BACKEND_DIR / "artifacts"
REPORTS_DIR = BACKEND_DIR / "generated_reports"

# Ensure runtime directories exist
for directory in [STORAGE_DIR, UPLOADS_DIR, ARTIFACTS_DIR, REPORTS_DIR]:
    directory.mkdir(parents=True, exist_ok=True)

# Load environment
env_path = BACKEND_DIR / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()

class Settings:
    PROJECT_NAME: str = "DataInsight AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Security and Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")
    @property
    def CORS_ORIGINS(self) -> list[str]:
        origins = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "https://data-backend-rt11.onrender.com",
        ]
        frontend = os.getenv("FRONTEND_URL", "")
        if frontend and frontend not in origins:
            origins.append(frontend)
        # Also allow any *.netlify.app domain
        return origins
    
    # Dataset and File Constraints
    MAX_UPLOAD_SIZE_MB: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "100"))
    MAX_UPLOAD_BYTES: int = MAX_UPLOAD_SIZE_MB * 1024 * 1024
    
    # Gemini AI Configuration
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{STORAGE_DIR / 'datainsight.db'}")
    
    # Cache / Session expiration (in-memory dataset TTL: 24h)
    DATASET_TTL_HOURS: int = 24

settings = Settings()
