"""FastAPI application entry point."""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import products, shopping

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup and shutdown events."""
    # Startup
    logger.info("Starting Render Room Backend API")
    logger.info(f"Debug mode: {settings.debug}")
    logger.info(f"Supabase URL: {settings.supabase_url}")

    # Show which environment is being used
    if settings.supabase_url.startswith("http://127.0.0.1") or settings.supabase_url.startswith("http://localhost"):
        logger.info("✅ Using .env.local (local Supabase)")
    else:
        logger.info("🌐 Using .env (production Supabase)")

    logger.info(f"CORS origins: {settings.cors_origins_list}")
    yield
    # Shutdown
    logger.info("Shutting down Render Room Backend API")


# Initialize FastAPI app
app = FastAPI(
    title="Render Room API",
    description="AI-powered room rendering with product placement",
    version="0.1.0",
    debug=settings.debug,
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(products.router)
app.include_router(shopping.router)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "Render Room API",
        "version": "0.1.0",
        "status": "running",
    }


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}