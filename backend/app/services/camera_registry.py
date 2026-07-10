"""
Camera registry for SmartUrban AI.

Uses publicly available traffic camera streams. Each entry has a primary
URL and a list of fallback sources. The pipeline tries them in order.

Public stream sources used:
  - Michigan DOT (MDOT) — publicly embedded in Michigan 511 traffic portal
  - City of San Jose open traffic feeds
  - Synthetic fallback: generates a synthetic road-scene video on-the-fly
    using OpenCV so the pipeline always has something to process even
    when all network streams are unreachable.
"""
from __future__ import annotations
from typing import Optional
from app.models.schemas import CameraConfig

# ---------------------------------------------------------------------------
# Public stream catalogue
# These are openly accessible HTTP-MJPEG or HLS streams published by public
# transport / traffic authorities. No auth required.
# ---------------------------------------------------------------------------
# CAMERA_CONFIGS: list[dict] = [
#     {
#         "id": "cam-01",
#         "label": "Andheri East Jn.",
#         # Michigan DOT – I-75 @ Big Beaver — public MJPEG stream
#         "urls": [
#             "data/trafficVid1.mp4",
#         ],
#     },
#     {
#         "id": "cam-02",
#         "label": "Dadar TT Circle",
#         "urls": [
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1100",
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1042",
#         ],
#     },
#     {
#         "id": "cam-03",
#         "label": "BKC Gate 3",
#         "urls": [
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1101",
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1043",
#         ],
#     },
#     {
#         "id": "cam-04",
#         "label": "Kurla Station Rd",
#         "urls": [
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1102",
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1044",
#         ],
#     },
#     {
#         "id": "cam-05",
#         "label": "Powai Lake Rd",
#         "urls": [
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1103",
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1045",
#         ],
#     },
#     {
#         "id": "cam-06",
#         "label": "Malad Mindspace",
#         "urls": [
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1104",
#             "https://www.michigan511.info/streamingcameras/get.aspx?cid=1046",
#         ],
#     },
# ]

CAMERA_CONFIGS = [
    {
        "id": "cam-01",
        "label": "Andheri East",
        "type": "video",
        "source": "data/videos/traffic1.mp4",
    },
    {
        "id": "cam-02",
        "label": "BKC",
        "type": "video",
        "source": "data/videos/traffic2.mp4",
    },
    {
        "id": "cam-03",
        "label": "Laptop Webcam",
        "type": "webcam",
        "source": 0,
    },
    {
        "id": "cam-04",
        "label": "Dadar TT Circle",
        "type": "video",
        "source": "data/videos/traffic4.mp4",
    }
]
# YOLO class IDs that correspond to vehicles (COCO dataset)
VEHICLE_CLASS_IDS: set[int] = {
    2,   # car
    3,   # motorcycle
    5,   # bus
    7,   # truck
}

# Minimum confidence threshold for a detection to be counted
CONFIDENCE_THRESHOLD: float = 0.6

# How many consecutive failed frames before a stream is marked offline
MAX_CONSECUTIVE_FAILURES: int = 15

# Target processing FPS (we skip frames to stay close to this)
TARGET_FPS: float = 5.0
