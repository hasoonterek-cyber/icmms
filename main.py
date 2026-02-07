
# main.py




from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import logging

from app.api.api_v1.api import api_router
from app.core.config import settings
from app.core.database import engine, Base
from app.core.security import create_first_superadmin
from app.middleware.audit import AuditMiddleware

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """مدیریت چرخه حیات برنامه"""
    # Startup
    logger.info("Starting up iCMMS Backend...")
    
    # ایجاد جداول دیتابیس
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # ایجاد ابرکاربر اولیه
    await create_first_superadmin()
    
    yield
    
    # Shutdown
    logger.info("Shutting down iCMMS Backend...")
    await engine.dispose()

app = FastAPI(
    title="iCMMS API",
    description="سیستم جامع مدیریت نگهداری و تعمیرات",
    version="1.0.0",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Audit middleware
app.add_middleware(AuditMiddleware)

# مسیرهای استاتیک
app.mount("/static", StaticFiles(directory="static"), name="static")

# Router اصلی
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
async def root():
    return {
        "message": "خوش آمدید به سامانه iCMMS",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "iCMMS Backend"}