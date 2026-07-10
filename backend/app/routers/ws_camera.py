"""
WebSocket endpoints for real-time camera detection data.

Endpoints
=========
  WS /ws/camera/{camera_id}
      Subscribe to detection results from a single camera.
      Sends a JSON message on every processed frame.

  WS /ws/cameras/all
      Subscribe to detection results from ALL cameras simultaneously.
      Each message includes the camera_id so the frontend can route it.

  GET /api/cameras
      REST snapshot — returns the latest DetectionResult for every camera.
      Useful for initial page load before the WS connects.

Message format (same for both WS endpoints)
============================================
{
  "type": "detection",          // or "status" | "error" | "ping"
  "camera_id": "cam-01",
  "timestamp": 1712345678.123,
  "payload": {
    "vehicle_count": 12,
    "confidence_avg": 0.821,
    "fps": 4.9,
    "label": "Andheri East Jn.",
    "frame_width": 640,
    "frame_height": 480
  }
}
"""
from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.responses import JSONResponse

from app.services.detector import detection_service
from app.models.schemas import WSMessage

logger = logging.getLogger("smarturban.ws")

router = APIRouter()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _make_detection_msg(result) -> dict:
    return {
        "type": "detection",
        "camera_id": result.camera_id,
        "timestamp": result.timestamp,
        "payload": {
            "label": result.label,
            "vehicle_count": result.vehicle_count,
            "confidence_avg": result.confidence_avg,
            "fps": result.fps,
            "frame_width": result.frame_width,
            "frame_height": result.frame_height,
            "frame_jpeg": result.frame_jpeg,
        },
    }


async def _send_json(ws: WebSocket, data: dict) -> bool:
    """Send JSON; return False if the connection is closed."""
    try:
        await ws.send_json(data)
        return True
    except Exception:
        return False


# ---------------------------------------------------------------------------
# Single-camera WebSocket
# ---------------------------------------------------------------------------
@router.websocket("/ws/camera/{camera_id}")
async def ws_single_camera(websocket: WebSocket, camera_id: str):
    """
    Stream detection results for one camera over WebSocket.

    The client sends any message to keep-alive; server sends
    detection frames continuously.
    """
    await websocket.accept()
    logger.info(f"WS client connected → camera {camera_id}")

    q = detection_service.subscribe(camera_id)
    if q is None:
        await websocket.send_json({
            "type": "error",
            "camera_id": camera_id,
            "timestamp": time.time(),
            "payload": {"message": f"Camera '{camera_id}' not found."},
        })
        await websocket.close()
        return

    # Send initial snapshot so the frontend shows something immediately
    latest = detection_service.latest(camera_id)
    if latest:
        await _send_json(websocket, _make_detection_msg(latest))

    # Ping task — keeps the connection alive and lets the client detect drops
    async def ping_loop():
        while True:
            await asyncio.sleep(10)
            ok = await _send_json(websocket, {
                "type": "ping",
                "camera_id": camera_id,
                "timestamp": time.time(),
                "payload": {},
            })
            if not ok:
                break

    ping_task = asyncio.create_task(ping_loop())

    try:
        while True:
            try:
                result = await asyncio.wait_for(q.get(), timeout=15.0)
            except asyncio.TimeoutError:
                # No frames for 15 s → camera might be stalled
                ok = await _send_json(websocket, {
                    "type": "status",
                    "camera_id": camera_id,
                    "timestamp": time.time(),
                    "payload": {"status": "stalled"},
                })
                if not ok:
                    break
                continue

            ok = await _send_json(websocket, _make_detection_msg(result))
            if not ok:
                break

    except WebSocketDisconnect:
        logger.info(f"WS client disconnected from camera {camera_id}")
    except Exception as e:
        logger.error(f"WS error on {camera_id}: {e}")
    finally:
        ping_task.cancel()
        detection_service.unsubscribe(camera_id, q)


# ---------------------------------------------------------------------------
# All-cameras WebSocket
# ---------------------------------------------------------------------------
@router.websocket("/ws/cameras/all")
async def ws_all_cameras(websocket: WebSocket):
    """
    Fan-out WebSocket: delivers detection results from ALL cameras to
    a single connection. The frontend uses this to drive the full CV panel.

    Messages are interleaved as they arrive (one asyncio task per camera
    merges everything into a single outbound stream).
    """
    await websocket.accept()
    logger.info("WS client connected → all cameras")

    # Create one queue per camera and merge them into a single merged queue
    camera_ids = detection_service.camera_ids()
    per_cam_queues: dict[str, asyncio.Queue] = {}
    merged: asyncio.Queue = asyncio.Queue(maxsize=200)

    async def forward(cid: str, src_q: asyncio.Queue):
        """Forward results from one camera queue into the merged queue."""
        while True:
            result = await src_q.get()
            try:
                merged.put_nowait(result)
            except asyncio.QueueFull:
                pass  # drop — consumer is slower than producers

    forward_tasks: list[asyncio.Task] = []
    for cid in camera_ids:
        q = detection_service.subscribe(cid)
        if q:
            per_cam_queues[cid] = q
            forward_tasks.append(asyncio.create_task(forward(cid, q)))

    # Send an immediate snapshot for all cameras
    for cid in camera_ids:
        latest = detection_service.latest(cid)
        if latest:
            await _send_json(websocket, _make_detection_msg(latest))

    # Ping
    async def ping_loop():
        while True:
            await asyncio.sleep(10)
            ok = await _send_json(websocket, {
                "type": "ping", "camera_id": "all",
                "timestamp": time.time(), "payload": {},
            })
            if not ok:
                break

    ping_task = asyncio.create_task(ping_loop())

    try:
        while True:
            try:
                result = await asyncio.wait_for(merged.get(), timeout=15.0)
            except asyncio.TimeoutError:
                ok = await _send_json(websocket, {
                    "type": "ping", "camera_id": "all",
                    "timestamp": time.time(), "payload": {"heartbeat": True},
                })
                if not ok:
                    break
                continue

            ok = await _send_json(websocket, _make_detection_msg(result))
            if not ok:
                break

    except WebSocketDisconnect:
        logger.info("WS client disconnected from all-cameras feed")
    except Exception as e:
        logger.error(f"WS all-cameras error: {e}")
    finally:
        ping_task.cancel()
        for t in forward_tasks:
            t.cancel()
        for cid, q in per_cam_queues.items():
            detection_service.unsubscribe(cid, q)


# ---------------------------------------------------------------------------
# REST snapshot endpoint
# ---------------------------------------------------------------------------
@router.get("/api/cameras")
async def get_all_cameras():
    """
    REST endpoint — returns latest detection result + status for every camera.
    Used by the frontend on initial load before WebSocket connects.
    """
    statuses = detection_service.all_statuses()
    results = []
    for s in statuses:
        latest = detection_service.latest(s.camera_id)
        results.append({
            "camera_id": s.camera_id,
            "label": s.label,
            "status": s.status,
            "vehicle_count": s.vehicle_count,
            "confidence_avg": s.confidence_avg,
            "fps": s.fps,
            "uptime_seconds": s.uptime_seconds,
            "latest": latest.model_dump() if latest else None,
        })
    return JSONResponse(content=results)


@router.get("/api/cameras/{camera_id}")
async def get_camera(camera_id: str):
    """REST endpoint for a single camera's latest result."""
    latest = detection_service.latest(camera_id)
    if latest is None:
        raise HTTPException(status_code=404, detail=f"Camera '{camera_id}' not found.")
    return JSONResponse(content=latest.model_dump())
