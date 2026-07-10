"""
SmartUrban AI — FastAPI Backend
================================
Entry point. Registers all routers, starts the DetectionService on startup,
and shuts it down cleanly on exit.

Run:
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

Or via the provided run.sh script.
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.ws_camera import router as camera_router
from app.services.detector import detection_service

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("smarturban.main")


# ---------------------------------------------------------------------------
# Lifespan — startup / shutdown
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start the camera detection workers on startup; stop them on shutdown."""
    logger.info("SmartUrban AI backend starting…")
    await detection_service.start()
    logger.info("All camera workers running. Server ready.")
    yield
    logger.info("Shutting down camera workers…")
    await detection_service.stop()
    logger.info("Shutdown complete.")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="SmartUrban AI — Backend API",
    description=(
        "Real-time urban monitoring backend. "
        "Provides YOLOv8 vehicle detection over WebSocket and REST. "
        "Research project — University of Mumbai."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow the Next.js dev server and any production origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",   # Next.js dev
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "*",                       # Open for demo — tighten in production
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(camera_router)


# ---------------------------------------------------------------------------
# Health / root
# ---------------------------------------------------------------------------
@app.get("/")
async def root():
    return {
        "service": "SmartUrban AI Backend",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
        "endpoints": {
            "ws_single": "ws://localhost:8000/ws/camera/{camera_id}",
            "ws_all":    "ws://localhost:8000/ws/cameras/all",
            "rest_all":  "GET /api/cameras",
            "rest_one":  "GET /api/cameras/{camera_id}",
        },
    }


@app.get("/health")
async def health():
    statuses = detection_service.all_statuses()
    live = sum(1 for s in statuses if s.status == "live")
    return {
        "status": "healthy",
        "cameras_total": len(statuses),
        "cameras_live": live,
        "cameras": [s.model_dump() for s in statuses],
    }