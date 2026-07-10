/**
 * useCameraFeed — React hook
 * ===========================
 * Connects to the SmartUrban AI FastAPI WebSocket endpoint and delivers
 * real-time detection results to React components.
 *
 * Usage:
 *   const { cameras, connected, error } = useCameraFeed();
 *
 * The hook connects to /ws/cameras/all on mount, reconnects automatically
 * on drop (exponential backoff, max 30 s), and cleans up on unmount.
 */

"use client";

import { useEffect, useRef, useState, useCallback } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface CameraData {
  camera_id: string;
  label: string;
  status: "live" | "offline" | "connecting" | "stalled";
  vehicle_count: number;
  confidence_avg: number;
  fps: number;
  last_updated: number; // Unix timestamp
  frame_jpeg?: string; 
}

export interface WSDetectionPayload {
  label: string;
  vehicle_count: number;
  confidence_avg: number;
  fps: number;
  frame_width: number;
  frame_height: number;
  frame_jpeg?: string;
}

export interface WSMessage {
  type: "detection" | "status" | "error" | "ping";
  camera_id: string;
  timestamp: number;
  payload: WSDetectionPayload | Record<string, unknown>;
}

interface UseCameraFeedReturn {
  cameras: Record<string, CameraData>;
  connected: boolean;
  error: string | null;
  reconnecting: boolean;
  totalVehicles: number;
}

// ─── Config ────────────────────────────────────────────────────────────────

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000/ws/cameras/all";

const INITIAL_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

// How long (ms) without a frame before we mark a camera as stalled
const STALE_TIMEOUT_MS = 20_000;

// ─── Hook ──────────────────────────────────────────────────────────────────

export function useCameraFeed(): UseCameraFeedReturn {
  const [cameras, setCameras] = useState<Record<string, CameraData>>({});
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const backoffRef = useRef<number>(INITIAL_BACKOFF_MS);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stalenessTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  // -- Staleness checker: marks cameras offline if no data arrives ----------
  const startStalenessCheck = useCallback(() => {
    if (stalenessTimer.current) clearInterval(stalenessTimer.current);
    stalenessTimer.current = setInterval(() => {
      const now = Date.now();
      setCameras((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const id of Object.keys(next)) {
          const cam = next[id];
          if (
            cam.status === "live" &&
            now - cam.last_updated > STALE_TIMEOUT_MS
          ) {
            next[id] = { ...cam, status: "stalled" };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 5_000);
  }, []);

  // -- Connect --------------------------------------------------------------
  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    if (wsRef.current) {
      wsRef.current.onclose = null; // prevent double-reconnect
      wsRef.current.close();
    }

    setReconnecting(backoffRef.current > INITIAL_BACKOFF_MS);
    setError(null);

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) return;
      setConnected(true);
      setReconnecting(false);
      setError(null);
      backoffRef.current = INITIAL_BACKOFF_MS; // reset backoff on success
      startStalenessCheck();
    };

    ws.onmessage = (event: MessageEvent<string>) => {
      if (!mountedRef.current) return;
      try {
        const msg: WSMessage = JSON.parse(event.data);

        if (msg.type === "ping") return; // heartbeat, ignore

        if (msg.type === "detection") {
          const p = msg.payload as WSDetectionPayload;
          setCameras((prev) => ({
            ...prev,
            [msg.camera_id]: {
              camera_id: msg.camera_id,
              label: p.label,
              status: "live",
              vehicle_count: p.vehicle_count,
              confidence_avg: p.confidence_avg,
              fps: p.fps,
              last_updated: msg.timestamp * 1000,
              frame_jpeg: p.frame_jpeg,
            },
          }));
        }

        if (msg.type === "status") {
          const p = msg.payload as Record<string, unknown>;
          if (p.status === "stalled") {
            setCameras((prev) =>
              prev[msg.camera_id]
                ? {
                    ...prev,
                    [msg.camera_id]: {
                      ...prev[msg.camera_id],
                      status: "stalled",
                    },
                  }
                : prev
            );
          }
        }

        if (msg.type === "error") {
          const p = msg.payload as Record<string, unknown>;
          setError(String(p.message ?? "Unknown error"));
        }
      } catch {
        // JSON parse failure — ignore malformed frame
      }
    };

    ws.onerror = () => {
      if (!mountedRef.current) return;
      setError("WebSocket connection error.");
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      setConnected(false);

      // Mark all live cameras as offline
      setCameras((prev) => {
        const next: Record<string, CameraData> = {};
        for (const [id, cam] of Object.entries(prev)) {
          next[id] = { ...cam, status: "offline" };
        }
        return next;
      });

      // Exponential backoff reconnect
      const delay = backoffRef.current;
      backoffRef.current = Math.min(delay * 2, MAX_BACKOFF_MS);
      reconnectTimer.current = setTimeout(connect, delay);
    };
  }, [startStalenessCheck]);

  // -- Mount / unmount ------------------------------------------------------
  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (stalenessTimer.current) clearInterval(stalenessTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  // -- Derived values -------------------------------------------------------
  const totalVehicles = Object.values(cameras).reduce(
    (sum, c) => sum + (c.status === "live" ? c.vehicle_count : 0),
    0
  );

  return { cameras, connected, error, reconnecting, totalVehicles };
}
