"""
Shared Pydantic schemas for SmartUrban AI backend.
"""
from __future__ import annotations
from pydantic import BaseModel, Field
from typing import Optional
import time


class CameraConfig(BaseModel):
    """Configuration for a single camera / stream source."""
    id: str
    label: str                  # Human-readable location name
    url: str                    # Stream URL (RTSP / HTTP / file path)
    enabled: bool = True


class DetectionResult(BaseModel):
    """Single-frame detection output from the YOLOv8 pipeline."""
    camera_id: str
    label: str
    timestamp: float = Field(default_factory=time.time)
    vehicle_count: int
    confidence_avg: float       # Mean confidence of all detections in frame
    frame_width: int
    frame_height: int
    fps: float                  # Processing FPS of the pipeline
    frame_jpeg: Optional[str] = None


class CameraStatus(BaseModel):
    """Current status snapshot for a camera, broadcast over WS."""
    camera_id: str
    label: str
    status: str                 # "live" | "offline" | "connecting" | "error"
    vehicle_count: int
    confidence_avg: float
    fps: float
    uptime_seconds: float
    error: Optional[str] = None


class WSMessage(BaseModel):
    """Envelope for all WebSocket messages sent to the frontend."""
    type: str                   # "detection" | "status" | "error" | "ping"
    camera_id: str
    payload: dict
    timestamp: float = Field(default_factory=time.time)
