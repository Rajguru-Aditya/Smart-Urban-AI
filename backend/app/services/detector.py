"""
YOLOv8 Vehicle Detection Pipeline — SmartUrban AI

Architecture
============
  CameraWorker          — one per camera; owns a stream handle + YOLO inference
    |
    ├─ _open_stream()   — tries each URL in order, falls back to synthetic
    ├─ _run_loop()      — async loop: grab frame → infer → broadcast
    └─ _infer()         — runs YOLOv8 on a frame, returns vehicle count

  DetectionService      — singleton; manages all CameraWorkers
    ├─ start()          — spawns workers for every enabled camera
    ├─ stop()           — graceful shutdown
    └─ latest(id)       — returns last DetectionResult for a camera

WebSocket consumers call DetectionService.subscribe(camera_id) to get a
queue that receives DetectionResult objects in real time.

Stream fallover order
=====================
  1. Primary URL from camera registry
  2. Fallback URLs from camera registry
  3. SyntheticRoadScene (always works — used for demo / offline scenarios)
"""
from __future__ import annotations

import asyncio
import logging
import time
from collections import defaultdict
from typing import Optional
import base64

import cv2
import numpy as np

from app.models.schemas import DetectionResult, CameraStatus
from app.services.camera_registry import (
    CAMERA_CONFIGS,
    VEHICLE_CLASS_IDS,
    CONFIDENCE_THRESHOLD,
    MAX_CONSECUTIVE_FAILURES,
    TARGET_FPS,
)
from app.services.synthetic_stream import SyntheticRoadScene

logger = logging.getLogger("smarturban.detector")

# ---------------------------------------------------------------------------
# Lazy YOLO model loader — loaded once, shared across all workers
# ---------------------------------------------------------------------------
_yolo_model = None
_yolo_lock = asyncio.Lock()


async def get_yolo_model():
    """Return the shared YOLOv8n model, loading it on first call."""
    global _yolo_model
    if _yolo_model is not None:
        return _yolo_model
    async with _yolo_lock:
        if _yolo_model is not None:
            return _yolo_model
        logger.info("Loading YOLOv8n model…")
        from ultralytics import YOLO  # type: ignore
        # yolov8n is the nano model — fast enough for real-time on CPU
        _yolo_model = YOLO("yolov8n.pt")
        logger.info("YOLOv8n loaded successfully.")
    return _yolo_model


# ---------------------------------------------------------------------------
# Camera worker
# ---------------------------------------------------------------------------
class CameraWorker:
    """
    Manages a single camera stream: opens it, runs YOLOv8 frame-by-frame,
    and pushes DetectionResult objects to all subscribed queues.
    """

    def __init__(self, config: dict) -> None:
        self.config = config

        self.camera_id = config["id"]
        self.label = config["label"]

        self.source = config["source"]
        self.type = config["type"]

        self._cap: Optional[cv2.VideoCapture] = None
        self._synthetic: Optional[SyntheticRoadScene] = None
        self._using_synthetic: bool = False

        self._queues: list[asyncio.Queue] = []
        self._task: Optional[asyncio.Task] = None
        self._running: bool = False

        self._consecutive_failures: int = 0
        self._start_time: float = 0.0
        self._last_result: Optional[DetectionResult] = None
        self._fps_tracker: list[float] = []

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #
    def subscribe(self) -> asyncio.Queue:
        """Return a queue that will receive DetectionResult objects."""
        q: asyncio.Queue = asyncio.Queue(maxsize=30)
        self._queues.append(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        if q in self._queues:
            self._queues.remove(q)

    @property
    def latest(self) -> Optional[DetectionResult]:
        return self._last_result

    @property
    def status(self) -> CameraStatus:
        uptime = time.time() - self._start_time if self._start_time else 0.0
        last = self._last_result
        return CameraStatus(
            camera_id=self.camera_id,
            label=self.label,
            status="live" if (self._running and self._consecutive_failures == 0) else
                   "offline" if not self._running else "error",
            vehicle_count=last.vehicle_count if last else 0,
            confidence_avg=last.confidence_avg if last else 0.0,
            fps=last.fps if last else 0.0,
            uptime_seconds=uptime,
        )

    async def start(self) -> None:
        self._running = True
        self._start_time = time.time()
        self._task = asyncio.create_task(self._run_loop())

    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        self._release_cap()

    # ------------------------------------------------------------------ #
    # Stream management
    # ------------------------------------------------------------------ #
    def _release_cap(self) -> None:
        if self._cap and self._cap.isOpened():
            self._cap.release()
        self._cap = None

    def _try_open_stream(self) -> bool:
        logger.info(
            f"[{self.camera_id}] Opening {self.type}: {self.source}"
        )

        cap = cv2.VideoCapture(self.source)

        if cap.isOpened():
            self._cap = cap
            self._using_synthetic = False
            logger.info(f"[{self.camera_id}] Stream opened.")
            return True

        logger.warning(
            f"[{self.camera_id}] Could not open source."
        )

        self._using_synthetic = True
        self._synthetic = SyntheticRoadScene(camera_id=self.camera_id)

        return True

    def _read_frame(self) -> tuple[bool, Optional[np.ndarray]]:
        """Read one frame from cap or synthetic."""
        if self._using_synthetic and self._synthetic:
            frame = self._synthetic.next_frame()
            return True, frame
        if self._cap and self._cap.isOpened():
            ret, frame = self._cap.read()

            if not ret:
                # rewind video
                self._cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                ret, frame = self._cap.read()

            return ret, frame if ret else None
        return False, None

    # ------------------------------------------------------------------ #
    # Inference
    # ------------------------------------------------------------------ #
    def _infer(self, model, frame: np.ndarray) -> tuple[int, float, np.ndarray]:
        """
        Run YOLOv8 inference on a frame.
        Returns (vehicle_count, mean_confidence, annotated_frame).
        """
        # Resize to 416 for speed (nano model)
        # resized = cv2.resize(frame, (416, 416))
        # results = model(resized, verbose=False, conf=CONFIDENCE_THRESHOLD)
        results = model(frame)

        annotated = results[0].plot()

        vehicle_boxes = []
        for result in results:
            if result.boxes is None:
                continue
            for box in result.boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                if cls_id in VEHICLE_CLASS_IDS and conf >= CONFIDENCE_THRESHOLD:
                    vehicle_boxes.append(conf)

        count = len(vehicle_boxes)
        avg_conf = float(np.mean(vehicle_boxes)) if vehicle_boxes else 0.0
        return count, avg_conf, annotated

    # ------------------------------------------------------------------ #
    # Main loop
    # ------------------------------------------------------------------ #
    async def _run_loop(self) -> None:
        model = await get_yolo_model()
        self._try_open_stream()

        interval = 1.0 / TARGET_FPS
        h, w = 480, 640  # fallback; updated on first real frame

        while self._running:
            loop_start = time.monotonic()

            try:
                # Read frame (offload blocking I/O to thread pool)
                ret, frame = await asyncio.get_event_loop().run_in_executor(
                    None, self._read_frame
                )
            except Exception as e:
                logger.error(f"[{self.camera_id}] Frame read error: {e}")
                ret, frame = False, None

            if not ret or frame is None:
                self._consecutive_failures += 1
                if self._consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
                    logger.warning(f"[{self.camera_id}] Too many failures, reconnecting…")
                    self._release_cap()
                    self._try_open_stream()
                    self._consecutive_failures = 0
                await asyncio.sleep(0.2)
                continue

            self._consecutive_failures = 0
            h, w = frame.shape[:2]

            # Inference (CPU-bound — run in thread pool)
            try:
                count, conf, annotated = await asyncio.get_event_loop().run_in_executor(
                    None, self._infer, model, frame
                )
            except Exception as e:
                logger.error(f"[{self.camera_id}] Inference error: {e}")
                await asyncio.sleep(interval)
                continue

            # Track FPS
            elapsed = time.monotonic() - loop_start
            self._fps_tracker.append(1.0 / max(elapsed, 0.001))
            if len(self._fps_tracker) > 30:
                self._fps_tracker.pop(0)
            measured_fps = float(np.mean(self._fps_tracker))

            # Encode frame as JPEG for streaming to frontend
            try:
                ok, jpeg_buf = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 60])
                frame_b64 = base64.b64encode(jpeg_buf).decode("utf-8") if ok else None
            except Exception as e:
                logger.error(f"[{self.camera_id}] JPEG encode error: {e}")
                frame_b64 = None

            result = DetectionResult(
                camera_id=self.camera_id,
                label=self.label,
                vehicle_count=count,
                confidence_avg=round(conf, 3),
                frame_width=w,
                frame_height=h,
                fps=round(measured_fps, 1),
                frame_jpeg=frame_b64,
                frame_annotated=annotated,
            )
            self._last_result = result

            # Broadcast to all subscribers (drop if queue full — non-blocking)
            for q in list(self._queues):
                try:
                    q.put_nowait(result)
                except asyncio.QueueFull:
                    pass  # consumer is slow; drop oldest
                except Exception:
                    pass

            # Throttle to TARGET_FPS
            loop_elapsed = time.monotonic() - loop_start
            sleep_time = max(0.0, interval - loop_elapsed)
            await asyncio.sleep(sleep_time)


# ---------------------------------------------------------------------------
# Detection service singleton
# ---------------------------------------------------------------------------
class DetectionService:
    """Singleton that owns all CameraWorkers."""

    def __init__(self) -> None:
        self._workers: dict[str, CameraWorker] = {}

    async def start(self) -> None:
        logger.info(f"Starting DetectionService with {len(CAMERA_CONFIGS)} cameras…")
        for cfg in CAMERA_CONFIGS:
            worker = CameraWorker(cfg)
            self._workers[cfg["id"]] = worker
            await worker.start()
        logger.info("DetectionService started.")

    async def stop(self) -> None:
        for worker in self._workers.values():
            await worker.stop()
        self._workers.clear()
        logger.info("DetectionService stopped.")

    def subscribe(self, camera_id: str) -> Optional[asyncio.Queue]:
        worker = self._workers.get(camera_id)
        return worker.subscribe() if worker else None

    def unsubscribe(self, camera_id: str, q: asyncio.Queue) -> None:
        worker = self._workers.get(camera_id)
        if worker:
            worker.unsubscribe(q)

    def latest(self, camera_id: str) -> Optional[DetectionResult]:
        worker = self._workers.get(camera_id)
        return worker.latest if worker else None

    def all_statuses(self) -> list[CameraStatus]:
        return [w.status for w in self._workers.values()]

    def camera_ids(self) -> list[str]:
        return list(self._workers.keys())


# Module-level singleton
detection_service = DetectionService()
