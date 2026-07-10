"""
Synthetic road-scene frame generator.

When a public stream is unreachable, this module generates realistic-looking
grayscale road frames with moving vehicle-shaped rectangles so the YOLOv8
pipeline always has frames to process and the WebSocket always has data to
push. This keeps the dashboard live during network issues / demo scenarios.

The generator produces frames at the target FPS via an async generator.
"""
from __future__ import annotations
import asyncio
import random
import time
import math
import numpy as np
import cv2


class SyntheticRoadScene:
    """
    Generates synthetic road frames at `fps` frames-per-second.

    Each "vehicle" is a filled rectangle moving horizontally across
    a grey tarmac background with painted lane markings. Vehicles
    have slight size variance to simulate cars vs. trucks.
    """

    def __init__(
        self,
        camera_id: str,
        width: int = 640,
        height: int = 480,
        fps: float = 5.0,
        base_vehicle_count: int = 8,
    ) -> None:
        self.camera_id = camera_id
        self.width = width
        self.height = height
        self.fps = fps
        self.base_vehicle_count = base_vehicle_count
        self._vehicles: list[dict] = []
        self._frame_idx: int = 0
        self._start_time = time.time()
        self._init_vehicles()

    # ------------------------------------------------------------------ #
    # Internal helpers
    # ------------------------------------------------------------------ #
    def _init_vehicles(self) -> None:
        """Spawn initial set of vehicles spread across the scene."""
        lane_ys = [int(self.height * 0.38), int(self.height * 0.55), int(self.height * 0.72)]
        for _ in range(self.base_vehicle_count):
            self._spawn_vehicle(random.choice(lane_ys), random_x=True)

    def _spawn_vehicle(self, lane_y: int, random_x: bool = False) -> None:
        w = random.randint(55, 95)
        h = random.randint(28, 46)
        speed = random.uniform(1.8, 4.2)
        x = random.randint(0, self.width) if random_x else -w - 10
        grey = random.randint(60, 180)
        self._vehicles.append({
            "x": float(x), "y": float(lane_y - h // 2),
            "w": w, "h": h,
            "speed": speed, "color": (grey, grey, grey),
        })

    def _update_vehicles(self) -> None:
        """Move all vehicles; respawn ones that leave the frame."""
        lane_ys = [int(self.height * 0.38), int(self.height * 0.55), int(self.height * 0.72)]
        for v in self._vehicles:
            v["x"] += v["speed"]
        self._vehicles = [v for v in self._vehicles if v["x"] < self.width + 10]
        # Maintain population
        while len(self._vehicles) < self.base_vehicle_count:
            self._spawn_vehicle(random.choice(lane_ys))

    def _draw_frame(self) -> np.ndarray:
        """Render one synthetic road frame as a BGR numpy array."""
        frame = np.full((self.height, self.width, 3), 55, dtype=np.uint8)

        # Road surface
        road_top = int(self.height * 0.28)
        cv2.rectangle(frame, (0, road_top), (self.width, self.height), (70, 70, 70), -1)

        # Lane markings (dashed white lines)
        dash_w, dash_gap = 40, 20
        for lane_frac in [0.48, 0.64]:
            ly = int(self.height * lane_frac)
            x = int((self._frame_idx * 3) % (dash_w + dash_gap))
            while x < self.width:
                cv2.line(frame, (x, ly), (min(x + dash_w, self.width), ly), (200, 200, 200), 2)
                x += dash_w + dash_gap

        # Horizon / sky gradient hint
        for i in range(road_top):
            alpha = i / road_top
            grey = int(110 + 40 * alpha)
            frame[i, :] = (grey, grey, grey)

        # Vehicles
        for v in self._vehicles:
            x1 = int(v["x"])
            y1 = int(v["y"])
            x2 = x1 + v["w"]
            y2 = y1 + v["h"]
            cv2.rectangle(frame, (x1, y1), (x2, y2), v["color"], -1)
            # Windshield highlight
            cv2.rectangle(frame, (x1 + 5, y1 + 4), (x2 - 5, y1 + 12), (160, 200, 210), -1)

        # Timestamp overlay
        ts = time.strftime("%Y-%m-%d %H:%M:%S")
        cv2.putText(frame, f"SYNTHETIC · {ts}", (8, self.height - 10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.38, (140, 140, 140), 1)
        cv2.putText(frame, self.camera_id.upper(), (8, 20),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.42, (160, 160, 160), 1)
        return frame

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #
    def next_frame(self) -> np.ndarray:
        """Return the next BGR frame and advance internal state."""
        self._update_vehicles()
        frame = self._draw_frame()
        self._frame_idx += 1
        return frame

    @property
    def visible_vehicle_count(self) -> int:
        return len(self._vehicles)

    async def frame_generator(self):
        """
        Async generator yielding (frame: np.ndarray, vehicle_count: int)
        tuples at self.fps rate.
        """
        interval = 1.0 / self.fps
        while True:
            t0 = asyncio.get_event_loop().time()
            yield self.next_frame(), self.visible_vehicle_count
            elapsed = asyncio.get_event_loop().time() - t0
            sleep = max(0.0, interval - elapsed)
            await asyncio.sleep(sleep)
