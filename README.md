# SmartUrban AI — FastAPI Backend

Real-time YOLOv8 vehicle detection over WebSocket, built for the SmartUrban AI research project (University of Mumbai).

---

## Architecture

```
smarturban-backend/
├── app/
│   ├── main.py                  ← FastAPI app, CORS, lifespan hooks
│   ├── models/
│   │   └── schemas.py           ← Pydantic types (DetectionResult, WSMessage…)
│   ├── routers/
│   │   └── ws_camera.py         ← WebSocket + REST endpoints
│   └── services/
│       ├── camera_registry.py   ← Stream URLs + YOLO config constants
│       ├── detector.py          ← CameraWorker + DetectionService singleton
│       └── synthetic_stream.py  ← Fallback synthetic road-scene generator
├── frontend/
│   ├── hooks/
│   │   └── useCameraFeed.ts     ← React hook (drop into Next.js project)
│   └── components/
│       └── CamerasPanel.tsx     ← Live CV panel (replaces static version)
├── requirements.txt
├── run.sh
└── README.md
```

### Data flow

```
Public CCTV stream (HTTP/RTSP)
        │
        ▼
  CameraWorker._run_loop()
        │  reads frame every 200ms (5 FPS target)
        ▼
  YOLOv8n inference (thread pool)
        │  counts COCO vehicle classes
        ▼
  DetectionResult pushed to subscriber queues
        │
        ▼
  WebSocket router → JSON message
        │
        ▼
  Next.js useCameraFeed hook → React state → CamerasPanel UI
```

### Failover strategy

```
1. Primary stream URL   ──► success → use it
        │ fail
        ▼
2. Fallback stream URLs ──► success → use it
        │ all fail
        ▼
3. SyntheticRoadScene   ──► always works (OpenCV generated frames)
```

---

## Quick start

### 1. Backend

```bash
cd smarturban-backend
bash run.sh

# With hot-reload during development:
bash run.sh --reload
```

The server starts at **http://localhost:8000**.

- Interactive docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health
- Camera snapshot: http://localhost:8000/api/cameras

### 2. Frontend

Copy the two frontend files into your Next.js project:

```
frontend/hooks/useCameraFeed.ts    →  src/hooks/useCameraFeed.ts
frontend/components/CamerasPanel.tsx →  src/components/CamerasPanel.tsx
```

Set the environment variable:

```bash
cp frontend/.env.local.example .env.local
# Edit .env.local if your backend runs on a different host/port
```

In `government-dashboard.tsx`, replace the static `CamerasPanel` component import with the new one:

```tsx
// Remove the inline CamerasPanel function
// Add at the top:
import CamerasPanel from "@/components/CamerasPanel";
```

That's it. The `{activeSection === "cameras" && <CamerasPanel />}` line stays the same.

---

## WebSocket API

### Single camera
```
WS ws://localhost:8000/ws/camera/{camera_id}
```

### All cameras (recommended)
```
WS ws://localhost:8000/ws/cameras/all
```

### Message format

```json
{
  "type": "detection",
  "camera_id": "cam-01",
  "timestamp": 1712345678.123,
  "payload": {
    "label": "Andheri East Jn.",
    "vehicle_count": 12,
    "confidence_avg": 0.821,
    "fps": 4.9,
    "frame_width": 640,
    "frame_height": 480
  }
}
```

Other `type` values: `"ping"` (heartbeat, ignore), `"status"`, `"error"`.

---

## REST API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Service info |
| GET | `/health` | All camera statuses |
| GET | `/api/cameras` | Latest detection for all cameras |
| GET | `/api/cameras/{id}` | Latest detection for one camera |

---

## Configuration

Edit `app/services/camera_registry.py`:

```python
CAMERA_CONFIGS = [
    {
        "id": "cam-01",
        "label": "Andheri East Jn.",
        "urls": [
            "rtsp://your-camera-ip/stream",   # primary
            "http://backup-stream-url",        # fallback
        ],
    },
    # ...
]

VEHICLE_CLASS_IDS = {2, 3, 5, 7}   # COCO: car, motorcycle, bus, truck
CONFIDENCE_THRESHOLD = 0.35
TARGET_FPS = 5.0
```

To use your own RTSP cameras, just swap the URLs. The rest of the pipeline is unchanged.

---

## COCO vehicle class IDs (for reference)

| ID | Class |
|----|-------|
| 1  | bicycle |
| 2  | car |
| 3  | motorcycle |
| 5  | bus |
| 7  | truck |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `fastapi` | Web framework |
| `uvicorn[standard]` | ASGI server (includes WebSocket support) |
| `ultralytics` | YOLOv8 model |
| `opencv-python-headless` | Frame capture + synthetic scene |
| `numpy` | Array ops |
| `pydantic` | Data validation / schemas |
| `aiohttp` | Async HTTP (optional stream health checks) |

---

*SmartUrban AI · University of Mumbai · Aditya Rajguru · Dr. Ahtesham Shaikh*
