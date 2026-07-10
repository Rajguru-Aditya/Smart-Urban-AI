/**
 * CamerasPanel — Live CV Feeds
 * ==============================
 * Replaces the static CamerasPanel in government-dashboard.tsx.
 * Connects to the SmartUrban AI FastAPI backend via the useCameraFeed hook
 * and renders real-time YOLOv8 vehicle counts + connection status for every
 * registered camera.
 *
 * Drop-in replacement: same props interface, same visual style.
 * Paste this component into government-dashboard.tsx and replace the old
 * static CamerasPanel with this one.
 */

"use client";

import { useCameraFeed, CameraData } from "@/hooks/useCameraFeed";

// ─── Helpers ───────────────────────────────────────────────────────────────

function statusColor(status: CameraData["status"]): string {
  switch (status) {
    case "live":       return "#4ade80";
    case "stalled":    return "#facc15";
    case "connecting": return "#38bdf8";
    case "offline":    return "#64748b";
    default:           return "#64748b";
  }
}

function densityColor(count: number): string {
  if (count >= 15) return "#f87171";
  if (count >= 8)  return "#fb923c";
  return "#4ade80";
}

function timeSince(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 5)  return "just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

// ─── Camera tile ───────────────────────────────────────────────────────────

function CameraTile({ cam }: { cam: CameraData }) {
  const sc = statusColor(cam.status);
  const dc = densityColor(cam.vehicle_count);
  const isLive = cam.status === "live";

  return (
    <div style={{
      background: "rgba(255,255,255,0.02)",
      border: `1px solid ${isLive ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)"}`,
      borderRadius: 8,
      overflow: "hidden",
      transition: "border-color 0.3s",
    }}>
      {/* Feed area — simulated bounding-box overlay */}
      <div style={{
        height: 190,
        position: "relative",
        background: isLive
          ? "radial-gradient(ellipse at 30% 60%, rgba(56,189,248,0.06) 0%, transparent 60%), linear-gradient(135deg, #0a1628, #0d1f35)"
          : "repeating-linear-gradient(45deg, #0d1117 0px, #0d1117 4px, #111820 4px, #111820 8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
          {isLive && cam.frame_jpeg && (
            <img
              src={`data:image/jpeg;base64,${cam.frame_jpeg}`}
              alt={cam.label}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          )}
        {/* Simulated bounding boxes when live */}
        {isLive && cam.vehicle_count > 0 && (
          <>
            {/* Render up to 4 representative boxes */}
            {[
              { l: "15%", t: "20%", w: 28, h: 18 },
              { l: "45%", t: "30%", w: 22, h: 15 },
              { l: "62%", t: "48%", w: 18, h: 13 },
              { l: "28%", t: "55%", w: 30, h: 19 },
            ].slice(0, Math.min(cam.vehicle_count, 4)).map((b, i) => (
              <div key={i} style={{
                position: "absolute",
                left: b.l, top: b.t,
                width: b.w, height: b.h,
                border: "2px solid rgba(255,0,0,0.7)",
                borderRadius: 2,
              }}>
                <div style={{
                  position: "absolute", top: -10, left: 0,
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: "0.42rem", color: "#ff0000", whiteSpace: "nowrap",
                }}>
                  {`vehicle ${cam.confidence_avg > 0 ? (cam.confidence_avg).toFixed(2) : "—"}`}
                </div>
              </div>
            ))}

            {/* "… and N more" label */}
            {cam.vehicle_count > 4 && (
              <div style={{
                position: "absolute", bottom: 6, right: 6,
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: "0.45rem", color: "rgba(255,0,0,0.6)",
              }}>
                +{cam.vehicle_count - 4} more
              </div>
            )}
          </>
        )}

        {/* Offline / stalled overlay */}
        {!isLive && (
          <div style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: "0.6rem",
            color: cam.status === "stalled" ? "#facc15" : "rgba(255,255,255,0.2)",
          }}>
            {cam.status === "stalled" ? "⟳ STALLED" :
             cam.status === "connecting" ? "⟳ CONNECTING" : "NO SIGNAL"}
          </div>
        )}

        {/* Live status pip */}
        <div style={{
          position: "absolute", top: 6, right: 6,
          width: 6, height: 6, borderRadius: "50%",
          background: sc,
          boxShadow: isLive ? `0 0 6px ${sc}` : "none",
          animation: isLive ? "blink 2s infinite" : "none",
        }} />

        {/* Camera ID */}
        <div style={{
          position: "absolute", bottom: 4, left: 6,
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: "0.5rem", color: "rgba(255,255,255,0.25)",
        }}>
          {cam.camera_id}
        </div>
      </div>

      {/* Stats row */}
      <div style={{ padding: "0.5rem 0.65rem" }}>
        <div style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: "0.68rem", color: "rgba(255,255,255,0.6)",
          fontWeight: 600, marginBottom: 4,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {cam.label}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {/* Vehicle count — big number */}
          <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
            <span style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: "1.1rem", color: dc, fontWeight: 700,
            }}>
              {isLive ? cam.vehicle_count : "—"}
            </span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.3)" }}>
              veh
            </span>
          </div>

          {/* FPS + last updated */}
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.58rem", color: "#ff0000" }}>
              {isLive ? `${cam.fps} fps` : cam.status.toUpperCase()}
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.52rem", color: "rgba(255,255,255,0.2)", marginTop: 1 }}>
              {cam.last_updated ? timeSince(cam.last_updated) : "—"}
            </div>
          </div>
        </div>

        {/* Confidence bar */}
        {isLive && cam.vehicle_count > 0 && (
          <div style={{ marginTop: 5, height: 2, background: "rgba(255,255,255,0.06)", borderRadius: 99 }}>
            <div style={{
              height: "100%",
              width: `${Math.round(cam.confidence_avg * 100)}%`,
              background: "#ff0000", borderRadius: 99,
              transition: "width 0.5s ease",
            }} />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main panel ────────────────────────────────────────────────────────────

export default function CamerasPanel() {
  const { cameras, connected, error, reconnecting, totalVehicles } = useCameraFeed();

  const cameraList = Object.values(cameras);
  const liveCount  = cameraList.filter(c => c.status === "live").length;

  // Summaries for the stats row
  const avgConfidence =
    cameraList.length > 0
      ? cameraList.reduce((s, c) => s + c.confidence_avg, 0) / cameraList.length
      : 0;
  const avgFps =
    cameraList.filter(c => c.fps > 0).length > 0
      ? cameraList.reduce((s, c) => s + c.fps, 0) /
        cameraList.filter(c => c.fps > 0).length
      : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>

      {/* Connection status banner */}
      {(error || reconnecting || !connected) && (
        <div style={{
          background: reconnecting
            ? "rgba(250,204,21,0.08)"
            : "rgba(248,113,113,0.08)",
          border: `1px solid ${reconnecting ? "rgba(250,204,21,0.25)" : "rgba(248,113,113,0.25)"}`,
          borderRadius: 8, padding: "0.65rem 1rem",
          display: "flex", alignItems: "center", gap: "0.65rem",
        }}>
          <span style={{ fontSize: "1rem" }}>{reconnecting ? "⟳" : "⚠️"}</span>
          <div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.68rem", color: reconnecting ? "#facc15" : "#f87171", fontWeight: 700 }}>
              {reconnecting ? "RECONNECTING TO BACKEND…" : "BACKEND DISCONNECTED"}
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.3)", marginTop: 2 }}>
              {error ?? "WebSocket connection lost. Retrying with backoff…"}
            </div>
          </div>
        </div>
      )}

      {/* Camera grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
        {cameraList.length > 0
          ? cameraList.map(c => <CameraTile key={c.camera_id} cam={c} />)
          : /* Loading skeleton */
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} style={{
                height: 140, background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.04)",
                borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.2)" }}>
                  {connected ? "WAITING FOR FRAMES…" : "CONNECTING…"}
                </span>
              </div>
            ))
        }
      </div>

      {/* Live stats strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem" }}>
        {[
          {
            label: "Cameras Live",
            value: `${liveCount} / ${cameraList.length || 6}`,
            color: liveCount > 0 ? "#4ade80" : "#64748b",
          },
          {
            label: "Total Vehicles Detected",
            value: connected ? String(totalVehicles) : "—",
            color: densityColor(totalVehicles / Math.max(liveCount, 1)),
          },
          {
            label: "Avg Confidence",
            value: avgConfidence > 0 ? `${(avgConfidence * 100).toFixed(1)}%` : "—",
            color: "#38bdf8",
          },
          {
            label: "Pipeline FPS (avg)",
            value: avgFps > 0 ? avgFps.toFixed(1) : "—",
            color: "#818cf8",
          },
        ].map(s => (
          <div key={s.label} style={{
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 8, padding: "0.85rem 1rem",
          }}>
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: "0.55rem", color: "rgba(255,255,255,0.3)",
              letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4,
            }}>
              {s.label}
            </div>
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: "1.4rem", color: s.color, fontWeight: 700,
            }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* YOLOv8 model info footer */}
      <div style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 8, padding: "0.75rem 1rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", gap: "2rem" }}>
          {[
            { k: "Model",   v: "YOLOv8n"             },
            { k: "Task",    v: "Vehicle Detection"    },
            { k: "Classes", v: "car, motorcycle, bus, truck, bicycle" },
            { k: "Conf Threshold", v: "0.35"          },
            { k: "Target FPS", v: "5.0"               },
          ].map(item => (
            <div key={item.k}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.25)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{item.k}</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.68rem", color: "#f59e0b", marginTop: 1 }}>{item.v}</div>
            </div>
          ))}
        </div>

        {/* WS connection badge */}
        <div style={{
          display: "flex", alignItems: "center", gap: "0.4rem",
          background: connected ? "rgba(52,211,153,0.08)" : "rgba(100,116,139,0.08)",
          border: `1px solid ${connected ? "rgba(52,211,153,0.2)" : "rgba(100,116,139,0.15)"}`,
          borderRadius: 6, padding: "0.35rem 0.75rem",
        }}>
          <div style={{
            width: 5, height: 5, borderRadius: "50%",
            background: connected ? "#34d399" : "#64748b",
            animation: connected ? "blink 2s infinite" : "none",
          }} />
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.6rem", color: connected ? "#34d399" : "#64748b" }}>
            {connected ? "WS LIVE" : reconnecting ? "RECONNECTING" : "DISCONNECTED"}
          </span>
        </div>
      </div>
    </div>
  );
}
