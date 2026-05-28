import logging
from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import engine, Base
from app.api.routers import auth, lectures, notes, search
from app.services.worker import worker_manager

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup tasks
    logger.info("Initializing database tables...")
    async with engine.begin() as conn:
        # Automatically creates tables if they don't exist
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables initialized successfully.")
    
    # Start background worker
    worker_manager.start()
    
    yield
    
    # Shutdown tasks
    worker_manager.stop()
    logger.info("Application shut down clean.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="API backend for transcribing lecture audio and generating rich academic notes using Gemini.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configurations for Next.js frontend calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Set to specific domains in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Base API Router to wrap all sub-routers
api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(lectures.router)
api_router.include_router(notes.router)
api_router.include_router(search.router)

app.include_router(api_router)

@app.get("/", tags=["health"])
async def root_health_check():
    """Simple API health check endpoint."""
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "database": "connected",
        "mock_mode": settings.USE_MOCK_TRANSCRIPTION or (settings.GEMINI_API_KEY == "")
    }
