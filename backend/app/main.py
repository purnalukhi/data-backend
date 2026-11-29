from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.api import (
    datasets,
    overview,
    quality,
    cleaning,
    eda,
    hypothesis,
    feature_engineering,
    models,
    ai,
    reports
)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="DataInsight AI - Complete AI-Powered Data Science and Analytics Platform API"
)

# Configure CORS — allow all origins in production so any Netlify domain works
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount all API routers under /api
api_prefix = settings.API_V1_STR
app.include_router(datasets.router, prefix=api_prefix)
app.include_router(overview.router, prefix=api_prefix)
app.include_router(quality.router, prefix=api_prefix)
app.include_router(cleaning.router, prefix=api_prefix)
app.include_router(eda.router, prefix=api_prefix)
app.include_router(hypothesis.router, prefix=api_prefix)
app.include_router(feature_engineering.router, prefix=api_prefix)
app.include_router(models.router, prefix=api_prefix)
app.include_router(ai.router, prefix=api_prefix)
app.include_router(reports.router, prefix=api_prefix)

@app.get("/api/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "gemini_configured": bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip() not in ("", "your_actual_gemini_api_key")),
        "gemini_model": settings.GEMINI_MODEL
    }

@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "Welcome to DataInsight AI Backend API",
        "documentation": "/docs",
        "health": "/api/health"
    }
