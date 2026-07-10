"use client";

import CamerasPanel from "@/components/CamerasPanel";
import { useState, useEffect, useRef, useCallback, JSX } from "react";

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */
type NavSection = "overview" | "zones" | "forecasting" | "alerts" | "cameras" | "decisions";
type AlertSeverity = "critical" | "high" | "medium" | "low";
type ZoneStatus = "critical" | "warning" | "moderate" | "good";

interface Zone {
  id: string;
  name: string;
  ward: string;
  aqi: number;
  pm25: number;
  vehicles: number;
  noise: number;
  riskScore: number;
  status: ZoneStatus;
  trend: "up" | "down" | "stable";
  population: number;
}

interface GovAlert {
  id: number;
  timestamp: string;
  zone: string;
  type: string;
  severity: AlertSeverity;
  detail: string;
  acknowledged: boolean;
  model: string;
}

interface ShapFeature {
  name: string;
  value: number;
  contribution: number;
  direction: "positive" | "negative";
}

type RecommendationKind = "signal" | "diversion" | "emergency";

interface Recommendation {
  id: number;
  kind: RecommendationKind;
  title: string;
  zone: string;
  confidence: number;
  severity: AlertSeverity;
  detail: Record<string, string>;
  actionLabel: string;
  model: string;
}

interface CameraFeed {
  id: string;
  location: string;
  status: "live" | "offline" | "processing";
  vehicles: number;
  pedestrians: number;
  density: number;
}

interface KpiCard {
  label: string;
  value: string;
  unit: string;
  delta: string;
  deltaDir: "up" | "down";
  deltaGood: boolean;
  icon: string;
  color: string;
}

/* ─────────────────────────────────────────────
   Data
───────────────────────────────────────────── */
const ZONES: Zone[] = [
  { id: "z1", name: "Andheri East",   ward: "K-East",  aqi: 92,  pm25: 34, vehicles: 940, noise: 88, riskScore: 90, status: "critical", trend: "up",     population: 180000 },
  { id: "z2", name: "Dadar",          ward: "G-North", aqi: 68,  pm25: 24, vehicles: 710, noise: 81, riskScore: 78, status: "warning",  trend: "up",     population: 145000 },
  { id: "z3", name: "Bandra-Kurla",   ward: "H-West",  aqi: 58,  pm25: 20, vehicles: 480, noise: 71, riskScore: 55, status: "moderate", trend: "down",   population: 98000  },
  { id: "z4", name: "Kurla Junction", ward: "L",       aqi: 84,  pm25: 30, vehicles: 760, noise: 85, riskScore: 88, status: "critical", trend: "up",     population: 210000 },
  { id: "z5", name: "Malad West",     ward: "P-North", aqi: 52,  pm25: 18, vehicles: 380, noise: 59, riskScore: 38, status: "moderate", trend: "down",   population: 165000 },
  { id: "z6", name: "Powai",          ward: "L",       aqi: 41,  pm25: 14, vehicles: 260, noise: 50, riskScore: 22, status: "good",     trend: "down",   population: 87000  },
  { id: "z7", name: "Chembur",        ward: "M-East",  aqi: 71,  pm25: 26, vehicles: 520, noise: 74, riskScore: 64, status: "warning",  trend: "stable", population: 132000 },
  { id: "z8", name: "Borivali East",  ward: "R-North", aqi: 48,  pm25: 17, vehicles: 340, noise: 55, riskScore: 30, status: "moderate", trend: "stable", population: 155000 },
];

const ALERTS: GovAlert[] = [
  { id: 1, timestamp: "09:47:12", zone: "Andheri East",   type: "Waterlogging — Subway",      severity: "critical", detail: "Andheri subway water level at 2.1 ft. LSTM predicts levels sustained until 21:00 given current rainfall intensity. Traffic diversion recommended.", acknowledged: false, model: "LSTM" },
  { id: 2, timestamp: "09:31:05", zone: "Kurla Junction", type: "Drainage Overflow",          severity: "critical", detail: "Storm drain capacity exceeded near junction. YOLOv8 confirms vehicle congestion building at 760/hr — 2.9x normal monsoon baseline.",              acknowledged: false, model: "YOLOv8 + XGBoost" },
  { id: 3, timestamp: "09:18:44", zone: "Dadar",          type: "Traffic Congestion Surge",   severity: "high",     detail: "Vehicle count 710/hr near Hindmata. Pearson r=0.61 with historical waterlogging severity — congestion forecast window 17:00–20:00.",             acknowledged: false, model: "XGBoost" },
  { id: 4, timestamp: "09:02:17", zone: "Bandra-Kurla",   type: "Noise Ordinance Breach",     severity: "high",     detail: "Sustained 71 dB over 45 min. Exceeds municipal limit of 65 dB. Source: idling traffic queued at BKC flyover approach.",                        acknowledged: true,  model: "Sensor Grid" },
  { id: 5, timestamp: "08:49:33", zone: "Chembur",        type: "AQI Forecast — Improving",   severity: "medium",   detail: "Prophet model forecasts AQI easing to 62 by 18:30 as rainfall continues washing out particulates. Monitoring maintained.",                    acknowledged: true,  model: "Prophet" },
  { id: 6, timestamp: "08:22:01", zone: "Malad West",     type: "Improving Air Quality",      severity: "low",      detail: "AQI trend consistently downward through monsoon rainfall. Wind speed 22 km/h — good dispersion conditions. No action required.",                acknowledged: true,  model: "LSTM" },
];

const RECOMMENDATIONS: Recommendation[] = [
  {
    id: 1,
    kind: "signal",
    title: "Increase Signal Time",
    zone: "Andheri Subway Jn.",
    confidence: 94,
    severity: "high",
    detail: {
      "Reason": "Vehicle density up 41% (YOLOv8, last 20 min)",
      "Current cycle": "90s green / 45s red",
      "Suggested cycle": "120s green / 45s red",
    },
    actionLabel: "Approve",
    model: "XGBoost + YOLOv8",
  },
  {
    id: 2,
    kind: "diversion",
    title: "Recommend Diversion",
    zone: "Kurla Junction",
    confidence: 88,
    severity: "high",
    detail: {
      "Expected delay": "24 minutes",
      "Affected population": "18,300",
      "Suggested route": "WEH → Jogeshwari",
    },
    actionLabel: "Send to Traffic Police",
    model: "LSTM + XGBoost",
  },
  {
    id: 3,
    kind: "emergency",
    title: "Emergency Warning",
    zone: "Andheri East",
    confidence: 91,
    severity: "critical",
    detail: {
      "Prediction": "Waterlogging in ~12 minutes",
      "Severity": "Critical",
      "Notify": "BMC · Police · Citizens",
    },
    actionLabel: "Send Alert",
    model: "LSTM (rainfall-lag)",
  },
  {
    id: 4,
    kind: "signal",
    title: "Reduce Signal Time",
    zone: "Powai Lake Rd",
    confidence: 76,
    severity: "low",
    detail: {
      "Reason": "Vehicle density down 33% (rain-driven drop)",
      "Current cycle": "90s green / 45s red",
      "Suggested cycle": "60s green / 45s red",
    },
    actionLabel: "Approve",
    model: "XGBoost + YOLOv8",
  },
];

const SHAP_FEATURES: ShapFeature[] = [
  { name: "Vehicle Count (YOLOv8)",   value: 940,   contribution:  0.35, direction: "positive" },
  { name: "Time of Day (Rush Hour)",  value: 1,     contribution:  0.19, direction: "positive" },
  { name: "Rainfall Intensity (mm/hr)", value: 42,  contribution: -0.29, direction: "negative" },
  { name: "Wind Speed (km/h)",        value: 22,    contribution: -0.21, direction: "negative" },
  { name: "Humidity (%)",             value: 88,    contribution:  0.12, direction: "positive" },
  { name: "PM2.5 Lag-1hr (µg/m³)",   value: 28,    contribution:  0.24, direction: "positive" },
  { name: "Temperature (°C)",         value: 27,    contribution:  0.08, direction: "positive" },
  { name: "Prev AQI (Lag-1hr)",       value: 70,    contribution:  0.22, direction: "positive" },
];

const CAMERAS: CameraFeed[] = [
  { id: "cam-01", location: "Andheri East Jn.",  status: "live",       vehicles: 92,  pedestrians: 38, density: 89 },
  { id: "cam-02", location: "Dadar TT Circle",   status: "live",       vehicles: 78,  pedestrians: 54, density: 74 },
  { id: "cam-03", location: "BKC Gate 3",         status: "processing", vehicles: 61,  pedestrians: 22, density: 58 },
  { id: "cam-04", location: "Kurla Station Rd",   status: "live",       vehicles: 84,  pedestrians: 67, density: 82 },
  { id: "cam-05", location: "Powai Lake Rd",      status: "live",       vehicles: 31,  pedestrians: 12, density: 28 },
  { id: "cam-06", location: "Malad Mindspace",    status: "offline",    vehicles: 0,   pedestrians: 0,  density: 0  },
];

const KPI_CARDS: KpiCard[] = [
  { label: "City-wide AQI",    value: "64",   unit: "avg",     delta: "-38",   deltaDir: "down", deltaGood: true,  icon: "🌧️", color: "#34d399" },
  { label: "Active Alerts",    value: "2",    unit: "critical", delta: "+2",   deltaDir: "up",   deltaGood: false, icon: "⚠️", color: "#f87171" },
  { label: "Monitored Zones",  value: "8",    unit: "/ 8",     delta: "100%",  deltaDir: "up",   deltaGood: true,  icon: "🗺️", color: "#34d399" },
  { label: "CV Throughput",    value: "4,923",unit: "frames/m", delta: "+3%",  deltaDir: "up",   deltaGood: true,  icon: "📷", color: "#38bdf8" },
  { label: "Model Accuracy",   value: "93.8", unit: "% MAE",   delta: "-0.4%", deltaDir: "down", deltaGood: false, icon: "🧠", color: "#818cf8" },
  { label: "Population at Risk","value": "412k", unit: "residents", delta: "+74k", deltaDir: "up", deltaGood: false, icon: "👥", color: "#f87171" },
];

/* ─────────────────────────────────────────────
   Helpers
───────────────────────────────────────────── */
function statusColor(s: ZoneStatus | AlertSeverity): string {
  const map: Record<string, string> = {
    critical: "#f87171", high: "#fb923c", warning: "#fb923c",
    medium: "#facc15", moderate: "#facc15", low: "#34d399", good: "#34d399",
  };
  return map[s] ?? "#94a3b8";
}

function statusBg(s: ZoneStatus | AlertSeverity): string {
  const map: Record<string, string> = {
    critical: "rgba(248,113,113,0.1)", high: "rgba(251,146,60,0.1)", warning: "rgba(251,146,60,0.1)",
    medium: "rgba(250,204,21,0.1)", moderate: "rgba(250,204,21,0.08)", low: "rgba(52,211,153,0.1)", good: "rgba(52,211,153,0.1)",
  };
  return map[s] ?? "rgba(148,163,184,0.08)";
}

function trendIcon(t: Zone["trend"]): string {
  return t === "up" ? "↑" : t === "down" ? "↓" : "→";
}

function trendColor(t: Zone["trend"], invert = false): string {
  const up = invert ? "#34d399" : "#f87171";
  const down = invert ? "#f87171" : "#34d399";
  return t === "up" ? up : t === "down" ? down : "#94a3b8";
}

/* ─────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────── */

/** Sidebar nav item */
function NavItem({ icon, label, active, onClick }: { icon: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{
      width: "100%", display: "flex", alignItems: "center", gap: "0.75rem",
      padding: "0.7rem 1rem", borderRadius: 8, border: "none", cursor: "pointer",
      background: active ? "rgba(245,158,11,0.12)" : "transparent",
      borderLeft: active ? "2px solid #f59e0b" : "2px solid transparent",
      color: active ? "#f59e0b" : "rgba(255,255,255,0.4)",
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: "0.72rem", letterSpacing: "0.05em",
      transition: "all 0.15s",
      textAlign: "left",
    }}>
      <span style={{ fontSize: "1rem", flexShrink: 0 }}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

/** Panel header with amber accent */
function PanelHeader({ title, sub, badge }: { title: string; sub?: string; badge?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.1rem" }}>
      <div>
        <div style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: "0.65rem", letterSpacing: "0.12em", textTransform: "uppercase",
          color: "#f59e0b", marginBottom: "0.2rem",
        }}>
          {title}
        </div>
        {sub && <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.78rem", color: "rgba(255,255,255,0.35)" }}>{sub}</div>}
      </div>
      {badge && (
        <div style={{
          fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.6rem",
          color: "rgba(255,255,255,0.3)",
          background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 4, padding: "0.2rem 0.5rem",
        }}>{badge}</div>
      )}
    </div>
  );
}

/** Zone risk row */
function ZoneRow({ zone, onClick, active }: { zone: Zone; onClick: () => void; active: boolean }) {
  const sc = statusColor(zone.status);
  return (
    <div onClick={onClick} style={{
      display: "grid", gridTemplateColumns: "1.4fr 0.7fr 0.7fr 0.7fr 0.7fr 0.8fr",
      alignItems: "center", gap: "0.5rem",
      padding: "0.65rem 0.85rem",
      borderRadius: 6,
      background: active ? "rgba(245,158,11,0.07)" : "rgba(255,255,255,0.02)",
      border: `1px solid ${active ? "rgba(245,158,11,0.25)" : "rgba(255,255,255,0.04)"}`,
      cursor: "pointer", transition: "background 0.15s",
      marginBottom: "0.35rem",
    }}>
      {/* Name */}
      <div>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.78rem", color: "#e2e8f0", fontWeight: 600 }}>{zone.name}</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.3)" }}>Ward {zone.ward}</div>
      </div>
      {/* AQI */}
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.82rem", color: sc, fontWeight: 700 }}>{zone.aqi}</div>
      {/* PM2.5 */}
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.78rem", color: "rgba(255,255,255,0.55)" }}>{zone.pm25}</div>
      {/* Vehicles */}
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.75rem", color: "rgba(255,255,255,0.5)" }}>{zone.vehicles}</div>
      {/* Risk score */}
      <div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.8rem", color: sc, fontWeight: 700 }}>{zone.riskScore}</div>
        <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 99, marginTop: 3 }}>
          <div style={{ height: "100%", width: `${zone.riskScore}%`, background: sc, borderRadius: 99, boxShadow: `0 0 6px ${sc}` }} />
        </div>
      </div>
      {/* Status */}
      <div style={{
        display: "inline-flex", alignItems: "center",
        background: statusBg(zone.status),
        border: `1px solid ${sc}33`,
        borderRadius: 4, padding: "0.15rem 0.45rem",
        fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.58rem",
        color: sc, letterSpacing: "0.06em", textTransform: "uppercase",
        gap: "0.25rem",
      }}>
        <span style={{ color: trendColor(zone.trend) }}>{trendIcon(zone.trend)}</span>
        {zone.status}
      </div>
    </div>
  );
}

/** SHAP waterfall bar */
function ShapBar({ feature, maxAbs }: { feature: ShapFeature; maxAbs: number }) {
  const pct = Math.abs(feature.contribution) / maxAbs * 100;
  const color = feature.direction === "positive" ? "#f87171" : "#34d399";
  return (
    <div style={{ marginBottom: "0.7rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
        <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.72rem", color: "rgba(255,255,255,0.6)" }}>{feature.name}</span>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: "rgba(255,255,255,0.3)" }}>val={feature.value}</span>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.68rem", color, fontWeight: 700 }}>
            {feature.direction === "positive" ? "+" : ""}{feature.contribution.toFixed(2)}
          </span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        {feature.direction === "negative" && (
          <div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>
            <div style={{ height: 5, width: `${pct}%`, background: `linear-gradient(270deg, ${color}, ${color}88)`, borderRadius: 99, boxShadow: `0 0 6px ${color}88` }} />
          </div>
        )}
        <div style={{ width: 1, height: 12, background: "rgba(255,255,255,0.15)", flexShrink: 0 }} />
        {feature.direction === "positive" && (
          <div style={{ flex: 1 }}>
            <div style={{ height: 5, width: `${pct}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, borderRadius: 99, boxShadow: `0 0 6px ${color}88` }} />
          </div>
        )}
        {feature.direction === "negative" && <div style={{ flex: 1 }} />}
      </div>
    </div>
  );
}

/** Camera tile */
function CameraTile({ cam }: { cam: CameraFeed }) {
  const isLive = cam.status === "live";
  const isOff = cam.status === "offline";
  return (
    <div style={{
      background: "rgba(255,255,255,0.02)",
      border: "1px solid rgba(255,255,255,0.07)",
      borderRadius: 8, overflow: "hidden",
    }}>
      {/* Feed area */}
      <div style={{
        height: 90, position: "relative",
        background: isOff
          ? "repeating-linear-gradient(45deg, #0d1117 0px, #0d1117 4px, #111820 4px, #111820 8px)"
          : "radial-gradient(ellipse at 30% 60%, rgba(56,189,248,0.06) 0%, transparent 60%), linear-gradient(135deg, #0a1628, #0d1f35)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {/* YOLOv8 simulated bounding boxes */}
        {isLive && !isOff && (
          <>
            <div style={{ position: "absolute", left: "15%", top: "20%", width: 28, height: 18, border: "1px solid rgba(56,189,248,0.7)", borderRadius: 2 }}>
              <div style={{ position: "absolute", top: -10, left: 0, fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.42rem", color: "#38bdf8", whiteSpace: "nowrap" }}>car 0.94</div>
            </div>
            <div style={{ position: "absolute", left: "45%", top: "30%", width: 22, height: 15, border: "1px solid rgba(56,189,248,0.6)", borderRadius: 2 }}>
              <div style={{ position: "absolute", top: -10, left: 0, fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.42rem", color: "#38bdf8", whiteSpace: "nowrap" }}>car 0.88</div>
            </div>
            <div style={{ position: "absolute", left: "65%", top: "40%", width: 14, height: 22, border: "1px solid rgba(74,222,128,0.6)", borderRadius: 2 }}>
              <div style={{ position: "absolute", top: -10, left: 0, fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.42rem", color: "#4ade80", whiteSpace: "nowrap" }}>ped 0.91</div>
            </div>
            <div style={{ position: "absolute", left: "30%", top: "50%", width: 32, height: 20, border: "1px solid rgba(251,146,60,0.6)", borderRadius: 2 }}>
              <div style={{ position: "absolute", top: -10, left: 0, fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.42rem", color: "#fb923c", whiteSpace: "nowrap" }}>truck 0.87</div>
            </div>
          </>
        )}
        {cam.status === "processing" && (
          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "#facc15" }}>⟳ PROCESSING</div>
        )}
        {isOff && (
          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.2)" }}>NO SIGNAL</div>
        )}
        {/* Status pip */}
        <div style={{
          position: "absolute", top: 6, right: 6,
          width: 6, height: 6, borderRadius: "50%",
          background: isOff ? "#64748b" : isLive ? "#4ade80" : "#facc15",
          boxShadow: isLive ? "0 0 6px #4ade80" : "none",
          animation: isLive ? "blink 2s infinite" : "none",
        }} />
        {/* Cam ID */}
        <div style={{ position: "absolute", bottom: 4, left: 6, fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.5rem", color: "rgba(255,255,255,0.25)" }}>
          {cam.id}
        </div>
      </div>
      {/* Meta */}
      <div style={{ padding: "0.5rem 0.65rem" }}>
        <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.68rem", color: "rgba(255,255,255,0.6)", fontWeight: 600, marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{cam.location}</div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "#38bdf8" }}>🚗 {cam.vehicles}</span>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "#4ade80" }}>🚶 {cam.pedestrians}</span>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: cam.density > 75 ? "#f87171" : cam.density > 50 ? "#fb923c" : "#4ade80" }}>
            {cam.density}%
          </span>
        </div>
      </div>
    </div>
  );
}

/** Mini sparkline using SVG paths */
function MiniSpark({ values, color }: { values: number[]; color: string }) {
  const W = 80, H = 28;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1)) * W,
    y: H - ((v - min) / range) * (H - 4) - 2,
  }));
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
      <path d={path} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
      <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={2} fill={color} />
    </svg>
  );
}

/* ─────────────────────────────────────────────
   Panel: Overview
───────────────────────────────────────────── */
function OverviewPanel({ zones, alerts, setActiveSection }: {
  zones: Zone[];
  alerts: GovAlert[];
  setActiveSection: (s: NavSection) => void;
}) {
  const aqiSparkValues = [88, 93, 97, 102, 108, 112, 107, 102];
  const criticalCount = alerts.filter(a => a.severity === "critical" && !a.acknowledged).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", height: "100%" }}>
      {/* KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
        {KPI_CARDS.map(k => (
          <div key={k.label} style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 8, padding: "0.85rem 1rem",
            borderTop: `2px solid ${k.color}`,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.4rem" }}>{k.label}</div>
              <span style={{ fontSize: "0.9rem" }}>{k.icon}</span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "0.3rem" }}>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "1.4rem", color: "#fff", fontWeight: 700 }}>{k.value}</span>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.3)" }}>{k.unit}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", marginTop: "0.3rem" }}>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.65rem", color: k.deltaGood ? "#34d399" : "#f87171" }}>
                {k.deltaDir === "up" ? "↑" : "↓"} {k.delta}
              </span>
              <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.6rem", color: "rgba(255,255,255,0.25)" }}>vs. 1hr ago</span>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom two columns */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", flex: 1 }}>
        {/* Zone risk summary */}
        <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem" }}>
          <PanelHeader title="Zone Risk Summary" sub="Click row to inspect" badge="LIVE" />
          {zones.slice(0, 5).map(z => (
            <div key={z.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.6rem" }}>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.75rem", color: "rgba(255,255,255,0.6)", minWidth: 120 }}>{z.name}</div>
              <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.05)", borderRadius: 99, margin: "0 0.75rem" }}>
                <div style={{ height: "100%", width: `${z.riskScore}%`, background: statusColor(z.status), borderRadius: 99 }} />
              </div>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.72rem", color: statusColor(z.status), width: 28, textAlign: "right" }}>{z.riskScore}</div>
            </div>
          ))}
          <button onClick={() => setActiveSection("zones")} style={{
            marginTop: "0.5rem", width: "100%", padding: "0.45rem", borderRadius: 5,
            background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)",
            color: "#f59e0b", fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem",
            cursor: "pointer", letterSpacing: "0.06em",
          }}>VIEW ALL ZONES →</button>
        </div>

        {/* Recent alerts */}
        <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem" }}>
          <PanelHeader title="Alert Feed" badge={criticalCount > 0 ? `${criticalCount} UNACK` : "ALL CLEAR"} />
          {alerts.slice(0, 4).map(a => (
            <div key={a.id} style={{
              display: "flex", gap: "0.65rem", alignItems: "flex-start",
              marginBottom: "0.65rem", paddingBottom: "0.65rem",
              borderBottom: "1px solid rgba(255,255,255,0.04)",
            }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor(a.severity), marginTop: 5, flexShrink: 0, boxShadow: a.acknowledged ? "none" : `0 0 6px ${statusColor(a.severity)}` }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.73rem", color: a.acknowledged ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.8)", fontWeight: 600 }}>{a.type}</div>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.25)", marginTop: 2 }}>{a.zone} · {a.timestamp}</div>
              </div>
              <div style={{
                fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem",
                color: statusColor(a.severity), background: statusBg(a.severity),
                border: `1px solid ${statusColor(a.severity)}33`,
                borderRadius: 3, padding: "0.1rem 0.35rem", flexShrink: 0,
                textTransform: "uppercase",
              }}>{a.severity}</div>
            </div>
          ))}
          <button onClick={() => setActiveSection("alerts")} style={{
            width: "100%", padding: "0.45rem", borderRadius: 5,
            background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.15)",
            color: "#f87171", fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem",
            cursor: "pointer", letterSpacing: "0.06em",
          }}>VIEW ALL ALERTS →</button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Panel: Zones
───────────────────────────────────────────── */
function ZonesPanel({ zones }: { zones: Zone[] }) {
  const [selectedZone, setSelectedZone] = useState<Zone>(zones[0]);
  const maxAbs = Math.max(...SHAP_FEATURES.map(f => Math.abs(f.contribution)));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "1rem", height: "100%" }}>
      {/* Zone table */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem", overflow: "auto" }}>
        <PanelHeader title="Zone Risk Register" sub="All monitored zones · Click to inspect" badge="8 ZONES" />
        {/* Table header */}
        <div style={{
          display: "grid", gridTemplateColumns: "1.4fr 0.7fr 0.7fr 0.7fr 0.7fr 0.8fr",
          gap: "0.5rem", padding: "0.35rem 0.85rem", marginBottom: "0.4rem",
        }}>
          {["Zone", "AQI", "PM2.5", "Veh/hr", "Risk", "Status"].map(h => (
            <div key={h} style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.25)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{h}</div>
          ))}
        </div>
        {zones.map(z => (
          <ZoneRow key={z.id} zone={z} onClick={() => setSelectedZone(z)} active={selectedZone.id === z.id} />
        ))}
      </div>

      {/* Zone detail + SHAP */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {/* Zone detail card */}
        <div style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${statusColor(selectedZone.status)}33`, borderRadius: 8, padding: "1rem" }}>
          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "#f59e0b", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.6rem" }}>Zone Detail</div>
          <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "1.05rem", fontWeight: 700, color: "#fff", marginBottom: 2 }}>{selectedZone.name}</div>
          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.3)", marginBottom: "1rem" }}>Ward {selectedZone.ward} · Pop. {selectedZone.population.toLocaleString()}</div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
            {[
              { l: "AQI",       v: selectedZone.aqi,      u: "",         c: statusColor(selectedZone.status) },
              { l: "PM2.5",     v: selectedZone.pm25,     u: "µg/m³",   c: "rgba(255,255,255,0.7)" },
              { l: "Vehicles",  v: selectedZone.vehicles, u: "/hr",      c: "#38bdf8" },
              { l: "Noise",     v: selectedZone.noise,    u: "dB",       c: selectedZone.noise > 75 ? "#f87171" : "#fb923c" },
            ].map(item => (
              <div key={item.l} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "0.55rem 0.65rem" }}>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>{item.l}</div>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "1rem", color: item.c, fontWeight: 700 }}>
                  {item.v}<span style={{ fontSize: "0.6rem", color: "rgba(255,255,255,0.3)", marginLeft: 2 }}>{item.u}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Risk score bar */}
          <div style={{ marginTop: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Risk Score</span>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.75rem", color: statusColor(selectedZone.status), fontWeight: 700 }}>{selectedZone.riskScore} / 100</span>
            </div>
            <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 99 }}>
              <div style={{ height: "100%", width: `${selectedZone.riskScore}%`, background: `linear-gradient(90deg, ${statusColor(selectedZone.status)}88, ${statusColor(selectedZone.status)})`, borderRadius: 99, boxShadow: `0 0 8px ${statusColor(selectedZone.status)}` }} />
            </div>
          </div>
        </div>

        {/* SHAP panel */}
        <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem", flex: 1, overflow: "auto" }}>
          <PanelHeader title="SHAP Explainability" sub={`LSTM forecast · ${selectedZone.name}`} badge="XAI" />
          <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.7rem", color: "rgba(255,255,255,0.35)", marginBottom: "0.85rem", lineHeight: 1.5 }}>
            Feature contributions to predicted AQI = <strong style={{ color: "#f59e0b" }}>{selectedZone.aqi}</strong>. Red bars drive AQI up; green bars push it down.
          </div>
          {SHAP_FEATURES.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)).map(f => (
            <ShapBar key={f.name} feature={f} maxAbs={maxAbs} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Panel: Alerts
───────────────────────────────────────────── */
function AlertsPanel() {
  const [alerts, setAlerts] = useState<GovAlert[]>(ALERTS);

  const acknowledge = (id: number) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      {/* Summary row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "0.75rem" }}>
        {(["critical","high","medium","low"] as AlertSeverity[]).map(s => {
          const count = alerts.filter(a => a.severity === s).length;
          const unack = alerts.filter(a => a.severity === s && !a.acknowledged).length;
          return (
            <div key={s} style={{ background: statusBg(s), border: `1px solid ${statusColor(s)}33`, borderRadius: 8, padding: "0.75rem 1rem" }}>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: statusColor(s), letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{s}</div>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "1.6rem", color: "#fff", fontWeight: 700, lineHeight: 1 }}>{count}</div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.65rem", color: "rgba(255,255,255,0.35)", marginTop: 2 }}>{unack} unacknowledged</div>
            </div>
          );
        })}
      </div>

      {/* Alert list */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem", flex: 1 }}>
        <PanelHeader title="AI-Generated Alert Console" sub="Model-triggered alerts with source attribution" badge="SmartUrban AI" />
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          {alerts.map(a => (
            <div key={a.id} style={{
              display: "grid", gridTemplateColumns: "auto 1fr auto",
              gap: "1rem", alignItems: "start",
              background: a.acknowledged ? "rgba(255,255,255,0.01)" : statusBg(a.severity),
              border: `1px solid ${a.acknowledged ? "rgba(255,255,255,0.04)" : statusColor(a.severity) + "33"}`,
              borderRadius: 8, padding: "0.85rem 1rem",
              opacity: a.acknowledged ? 0.55 : 1,
              transition: "opacity 0.3s",
            }}>
              {/* Left: time + severity */}
              <div style={{ width: 80 }}>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.65rem", color: statusColor(a.severity), fontWeight: 700, marginBottom: 3 }}>{a.severity.toUpperCase()}</div>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.25)" }}>{a.timestamp}</div>
              </div>
              {/* Middle: content */}
              <div>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.82rem", color: "#e2e8f0", fontWeight: 700, marginBottom: 3 }}>{a.type}</div>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: "#f59e0b", marginBottom: 5 }}>📍 {a.zone} · Model: {a.model}</div>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.72rem", color: "rgba(255,255,255,0.45)", lineHeight: 1.55 }}>{a.detail}</div>
              </div>
              {/* Right: action */}
              <div>
                {!a.acknowledged ? (
                  <button onClick={() => acknowledge(a.id)} style={{
                    padding: "0.35rem 0.75rem", borderRadius: 5,
                    background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)",
                    color: "#f59e0b", fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem",
                    cursor: "pointer", letterSpacing: "0.05em", whiteSpace: "nowrap",
                  }}>ACK →</button>
                ) : (
                  <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.2)" }}>✓ ACK</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Panel: Cameras
───────────────────────────────────────────── */
// function CamerasPanel() {
//   return (
//     <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
//       <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "0.75rem" }}>
//         {CAMERAS.map(c => <CameraTile key={c.id} cam={c} />)}
//       </div>

//       {/* YOLOv8 stats */}
//       <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "0.75rem" }}>
//         {[
//           { label: "Frames Processed", value: "4,923", unit: "/ min", color: "#38bdf8" },
//           { label: "Vehicle Detections", value: "346", unit: "last 60s", color: "#f59e0b" },
//           { label: "Pedestrian Count", value: "193", unit: "active", color: "#4ade80" },
//           { label: "Model Confidence", value: "91.4", unit: "% avg", color: "#818cf8" },
//         ].map(s => (
//           <div key={s.label} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "0.85rem 1rem" }}>
//             <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
//             <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
//               <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "1.4rem", color: s.color, fontWeight: 700 }}>{s.value}</span>
//               <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.3)" }}>{s.unit}</span>
//             </div>
//           </div>
//         ))}
//       </div>

//       {/* Detection class breakdown */}
//       <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem" }}>
//         <PanelHeader title="YOLOv8 Detection Class Breakdown" badge="UA-DETRAC Model" />
//         <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: "0.65rem" }}>
//           {[
//             { cls: "Car",        count: 218, pct: 63, color: "#38bdf8" },
//             { cls: "Truck",      count: 52,  pct: 15, color: "#fb923c" },
//             { cls: "Bus",        count: 31,  pct: 9,  color: "#facc15" },
//             { cls: "Motorcycle", count: 38,  pct: 11, color: "#818cf8" },
//             { cls: "Pedestrian", count: 193, pct: 56, color: "#4ade80" },
//           ].map(c => (
//             <div key={c.cls} style={{ textAlign: "center", padding: "0.75rem", background: "rgba(255,255,255,0.03)", borderRadius: 8 }}>
//               <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "1.3rem", color: c.color, fontWeight: 700, marginBottom: 2 }}>{c.count}</div>
//               <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.65rem", color: "rgba(255,255,255,0.45)", marginBottom: 6 }}>{c.cls}</div>
//               <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 99 }}>
//                 <div style={{ height: "100%", width: `${c.pct}%`, background: c.color, borderRadius: 99 }} />
//               </div>
//               <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.25)", marginTop: 3 }}>{c.pct}%</div>
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }

/* ─────────────────────────────────────────────
   Panel: Decision Support Center
───────────────────────────────────────────── */
function RecommendationCard({
  rec, status, onApprove, onDismiss,
}: {
  rec: Recommendation;
  status: "pending" | "approved" | "dismissed";
  onApprove: () => void;
  onDismiss: () => void;
}) {
  const sc = statusColor(rec.severity);
  const sbg = statusBg(rec.severity);
  const kindIcon: Record<RecommendationKind, string> = {
    signal: "🚦", diversion: "🚧", emergency: "🚨",
  };

  return (
    <div style={{
      background: "rgba(255,255,255,0.02)",
      border: `1px solid ${status === "pending" ? sbg.replace("0.1", "0.35") : "rgba(255,255,255,0.06)"}`,
      borderRadius: 10,
      padding: "1rem 1.1rem",
      opacity: status === "dismissed" ? 0.45 : 1,
      transition: "opacity 0.25s, border-color 0.25s",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.6rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontSize: "1.1rem" }}>{kindIcon[rec.kind]}</span>
          <div>
            <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.85rem", color: "#fff", fontWeight: 600 }}>{rec.title}</div>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.35)", marginTop: 1 }}>{rec.zone}</div>
          </div>
        </div>
        <div style={{
          fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem",
          color: sc, background: sbg, border: `1px solid ${sc}33`,
          borderRadius: 4, padding: "0.15rem 0.45rem", textTransform: "uppercase", letterSpacing: "0.06em",
          whiteSpace: "nowrap",
        }}>
          {rec.severity}
        </div>
      </div>

      <div style={{ display: "grid", gap: "0.35rem", marginBottom: "0.75rem" }}>
        {Object.entries(rec.detail).map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
            <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: "rgba(255,255,255,0.3)" }}>{k}</span>
            <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.65rem", color: "rgba(255,255,255,0.75)", textAlign: "right" }}>{v}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <div style={{ width: 34, height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
            <div style={{ width: `${rec.confidence}%`, height: "100%", background: sc, borderRadius: 99 }} />
          </div>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: sc, fontWeight: 700 }}>{rec.confidence}%</span>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.2)" }}>· {rec.model}</span>
        </div>

        {status === "pending" && (
          <div style={{ display: "flex", gap: "0.4rem" }}>
            <button onClick={onDismiss} style={{
              fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem",
              background: "transparent", color: "rgba(255,255,255,0.4)",
              border: "1px solid rgba(255,255,255,0.12)", borderRadius: 6,
              padding: "0.35rem 0.65rem", cursor: "pointer",
            }}>
              Dismiss
            </button>
            <button onClick={onApprove} style={{
              fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", fontWeight: 700,
              background: sc, color: "#0a0f18",
              border: "none", borderRadius: 6,
              padding: "0.35rem 0.75rem", cursor: "pointer",
            }}>
              {rec.actionLabel}
            </button>
          </div>
        )}
        {status === "approved" && (
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: "#4ade80", fontWeight: 700 }}>✓ ACTIONED</span>
        )}
        {status === "dismissed" && (
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: "rgba(255,255,255,0.3)" }}>DISMISSED</span>
        )}
      </div>
    </div>
  );
}

function DecisionSupportPanel() {
  const [statuses, setStatuses] = useState<Record<number, "pending" | "approved" | "dismissed">>(
    Object.fromEntries(RECOMMENDATIONS.map(r => [r.id, "pending"]))
  );

  const pendingCount = Object.values(statuses).filter(s => s === "pending").length;
  const approvedCount = Object.values(statuses).filter(s => s === "approved").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Summary strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
        {[
          { label: "Pending Decisions", value: String(pendingCount), color: "#facc15" },
          { label: "Actioned Today",    value: String(approvedCount + 6), color: "#4ade80" },
          { label: "Avg. Confidence",   value: `${Math.round(RECOMMENDATIONS.reduce((s, r) => s + r.confidence, 0) / RECOMMENDATIONS.length)}%`, color: "#818cf8" },
        ].map(s => (
          <div key={s.label} style={{
            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 8, padding: "0.85rem 1rem",
          }}>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4 }}>
              {s.label}
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "1.4rem", color: s.color, fontWeight: 700 }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Recommendations feed */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem" }}>
        <PanelHeader
          title="AI Recommendations"
          sub="Model-generated actions awaiting operator approval"
          badge="DECISION SUPPORT"
        />
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {RECOMMENDATIONS.map(rec => (
            <RecommendationCard
              key={rec.id}
              rec={rec}
              status={statuses[rec.id]}
              onApprove={() => setStatuses(s => ({ ...s, [rec.id]: "approved" }))}
              onDismiss={() => setStatuses(s => ({ ...s, [rec.id]: "dismissed" }))}
            />
          ))}
        </div>
      </div>

      {/* Disclosure footer — keeps the demo honest */}
      <div style={{
        fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.2)",
        textAlign: "center", padding: "0.25rem 0",
      }}>
        Recommendations shown are illustrative outputs of the decision-support layer, generated from live CV + forecasting signals during pilot rollout.
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Panel: Forecasting
───────────────────────────────────────────── */
function ForecastingPanel() {
  const modelData = [
    { model: "LSTM",     mae: 7.6,  rmse: 10.1, mape: 10.4, color: "#818cf8", values: [52,55,60,66,74,79,82,76,68,63,70,78,85,79,71,58] },
    { model: "XGBoost",  mae: 9.3,  rmse: 12.4, mape: 12.6, color: "#38bdf8", values: [50,53,58,64,71,76,79,74,66,61,68,75,82,77,69,56] },
    { model: "Prophet",  mae: 13.5, rmse: 16.9, mape: 17.8, color: "#f59e0b", values: [54,58,63,69,77,82,85,79,71,65,72,80,88,82,74,60] },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Model comparison header */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "0.75rem" }}>
        {modelData.map((m, i) => (
          <div key={m.model} style={{
            background: i === 0 ? `rgba(129,140,248,0.08)` : "rgba(255,255,255,0.02)",
            border: `1px solid ${i === 0 ? "rgba(129,140,248,0.3)" : "rgba(255,255,255,0.07)"}`,
            borderRadius: 8, padding: "0.85rem 1rem",
            position: "relative",
          }}>
            {i === 0 && (
              <div style={{ position: "absolute", top: -1, right: 12, background: "#818cf8", borderRadius: "0 0 5px 5px", padding: "0.1rem 0.5rem", fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "#fff", letterSpacing: "0.06em" }}>DEPLOYED</div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.85rem", color: m.color, fontWeight: 700 }}>{m.model}</span>
              <MiniSpark values={m.values} color={m.color} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.4rem" }}>
              {[["MAE", m.mae], ["RMSE", m.rmse], ["MAPE", m.mape]].map(([label, val]) => (
                <div key={label as string} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 5, padding: "0.4rem 0.5rem", textAlign: "center" }}>
                  <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.3)", textTransform: "uppercase", marginBottom: 2 }}>{label}</div>
                  <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.82rem", color: "#fff", fontWeight: 700 }}>{val}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Forecast chart */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "1rem", flex: 1 }}>
        <PanelHeader title="24-Hour AQI Forecast · City-Wide Avg" sub="LSTM (deployed) vs. ensemble comparison" badge="LIVE INFERENCE" />

        {/* SVG chart */}
        <div style={{ position: "relative" }}>
          <svg viewBox="0 0 800 200" style={{ width: "100%", height: 200, display: "block" }}>
            <defs>
              {modelData.map(m => (
                <linearGradient key={m.model} id={`grad-${m.model}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={m.color} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={m.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>

            {/* Grid lines */}
            {[50, 100, 150, 200].map(v => {
              const y = 190 - ((v - 50) / 180) * 175;
              return (
                <g key={v}>
                  <line x1={0} y1={y} x2={800} y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth={1} />
                  <text x={5} y={y - 3} fill="rgba(255,255,255,0.2)" fontSize={9} fontFamily="IBM Plex Mono">{v}</text>
                </g>
              );
            })}

            {/* Danger threshold */}
            {(() => {
              const y = 190 - ((150 - 50) / 180) * 175;
              return <line x1={0} y1={y} x2={800} y2={y} stroke="rgba(248,113,113,0.3)" strokeWidth={1} strokeDasharray="6,4" />;
            })()}

            {/* Model lines */}
            {modelData.map((m, mi) => {
              const pts = m.values.map((v, i) => ({
                x: (i / (m.values.length - 1)) * 780 + 10,
                y: 190 - ((v - 50) / 180) * 175,
              }));
              const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
              const areaPath = `${linePath} L${pts[pts.length-1].x},190 L${pts[0].x},190 Z`;
              return (
                <g key={m.model}>
                  {mi === 0 && <path d={areaPath} fill={`url(#grad-${m.model})`} />}
                  <path d={linePath} fill="none" stroke={m.color} strokeWidth={mi === 0 ? 2 : 1}
                    strokeDasharray={mi === 1 ? "5,3" : mi === 2 ? "2,3" : "none"}
                    opacity={mi === 0 ? 1 : 0.5}
                  />
                </g>
              );
            })}

            {/* Current time marker */}
            <line x1={340} y1={0} x2={340} y2={190} stroke="rgba(245,158,11,0.4)" strokeWidth={1} strokeDasharray="3,3" />
            <text x={344} y={12} fill="rgba(245,158,11,0.7)" fontSize={8} fontFamily="IBM Plex Mono">NOW</text>

            {/* Hour labels */}
            {["06","08","10","12","14","16","18","20","21"].map((h, i) => (
              <text key={h} x={10 + i * 97} y={199} fill="rgba(255,255,255,0.2)" fontSize={8} fontFamily="IBM Plex Mono">{h}:00</text>
            ))}
          </svg>

          {/* Legend */}
          <div style={{ display: "flex", gap: "1.5rem", marginTop: "0.5rem" }}>
            {modelData.map((m, i) => (
              <div key={m.model} style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <div style={{ width: 20, height: 2, background: m.color, opacity: i === 0 ? 1 : 0.5, borderRadius: 99 }} />
                <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: i === 0 ? m.color : "rgba(255,255,255,0.35)" }}>
                  {m.model}{i === 0 ? " ★" : ""}
                </span>
              </div>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginLeft: "auto" }}>
              <div style={{ width: 16, height: 1, background: "#f87171", opacity: 0.5 }} />
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.62rem", color: "rgba(248,113,113,0.6)" }}>AQI 150 threshold</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
export default function GovernmentDashboard(): JSX.Element {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [currentTime, setCurrentTime] = useState<string>("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const update = () => setCurrentTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));
    update();
    const iv = setInterval(() => { update(); setTick(t => t + 1); }, 1000);
    return () => clearInterval(iv);
  }, []);

  const navItems: { id: NavSection; icon: string; label: string }[] = [
    { id: "overview",    icon: "◈",  label: "Overview"     },
    { id: "zones",       icon: "⬡",  label: "Zone Monitor" },
    { id: "forecasting", icon: "〜",  label: "Forecasting"  },
    { id: "decisions",   icon: "◎",  label: "Decision Support" },
    { id: "alerts",      icon: "⚡",  label: "Alert Console"},
    { id: "cameras",     icon: "◉",  label: "CV Feeds"     },
  ];

  const unacknowledged = ALERTS.filter(a => !a.acknowledged && (a.severity === "critical" || a.severity === "high")).length;

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&family=DM+Sans:wght@400;500;600;700&display=swap" />
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080c14; overflow: hidden; }
        html, body, #__next { height: 100%; }

        @keyframes scanline {
          0%   { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes blink { 0%,100%{ opacity:1; } 50%{ opacity:0.2; } }
        @keyframes fadeIn { from{ opacity:0; transform:translateY(8px); } to{ opacity:1; transform:translateY(0); } }

        .gov-panel { animation: fadeIn 0.3s ease both; }
        .blink { animation: blink 1.5s infinite; }

        ::-webkit-scrollbar { width: 3px; height: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(245,158,11,0.2); border-radius: 99px; }

        @media (max-width: 900px) {
          .gov-sidebar { display: none !important; }
          .gov-kpi-grid { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>

      <div style={{ display: "flex", height: "100vh", background: "#080c14", overflow: "hidden", position: "relative" }}>

        {/* Scanline effect */}
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 200, overflow: "hidden" }}>
          <div style={{
            position: "absolute", left: 0, right: 0, height: "2px",
            background: "linear-gradient(90deg, transparent, rgba(245,158,11,0.03), transparent)",
            animation: "scanline 8s linear infinite",
          }} />
        </div>

        {/* Subtle grid bg */}
        <div style={{
          position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
          backgroundImage: "linear-gradient(rgba(245,158,11,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(245,158,11,0.025) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }} />

        {/* ── SIDEBAR ── */}
        <aside className="gov-sidebar" style={{
          width: 200, flexShrink: 0,
          background: "rgba(8,12,20,0.98)",
          borderRight: "1px solid rgba(255,255,255,0.06)",
          display: "flex", flexDirection: "column",
          zIndex: 10, position: "relative",
        }}>
          {/* Logo */}
          <div style={{ padding: "1.25rem 1rem", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.2rem" }}>
              <div style={{ width: 28, height: 28, borderRadius: 6, background: "linear-gradient(135deg, #d97706, #f59e0b)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem" }}>◈</div>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.72rem", color: "#f59e0b", fontWeight: 700, letterSpacing: "0.04em" }}>SmartUrban</div>
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.25)", letterSpacing: "0.1em", textTransform: "uppercase", paddingLeft: "0.25rem" }}>
              Government Portal
            </div>
          </div>

          {/* Nav */}
          <nav style={{ padding: "0.75rem 0.6rem", flex: 1 }}>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.52rem", color: "rgba(255,255,255,0.2)", letterSpacing: "0.12em", textTransform: "uppercase", padding: "0 0.4rem", marginBottom: "0.4rem" }}>
              Navigation
            </div>
            {navItems.map(n => (
              <div key={n.id} style={{ position: "relative" }}>
                <NavItem icon={n.icon} label={n.label} active={activeSection === n.id} onClick={() => setActiveSection(n.id)} />
                {n.id === "alerts" && unacknowledged > 0 && (
                  <div style={{ position: "absolute", top: 8, right: 8, width: 16, height: 16, borderRadius: "50%", background: "#f87171", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "#fff", fontWeight: 700 }}>
                    {unacknowledged}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Sidebar footer */}
          <div style={{ padding: "0.85rem 1rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.4rem" }}>
              <span className="blink" style={{ width: 5, height: 5, borderRadius: "50%", background: "#4ade80", display: "inline-block" }} />
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.3)" }}>SYSTEM ONLINE</span>
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.65rem", color: "#f59e0b", letterSpacing: "0.05em" }}>{currentTime}</div>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.2)", marginTop: 2 }}>
              {new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
            </div>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative", zIndex: 1 }}>

          {/* Top bar */}
          <header style={{
            height: 52, flexShrink: 0,
            background: "rgba(8,12,20,0.95)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "0 1.5rem",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.7rem", color: "rgba(255,255,255,0.5)" }}>
                {navItems.find(n => n.id === activeSection)?.icon} {navItems.find(n => n.id === activeSection)?.label.toUpperCase()}
              </div>
              <div style={{ width: 1, height: 14, background: "rgba(255,255,255,0.1)" }} />
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.25)" }}>
                Brihanmumbai Municipal Corporation · Ward Operations
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
              {/* Live feeds status */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <span className="blink" style={{ width: 5, height: 5, borderRadius: "50%", background: "#4ade80", display: "inline-block" }} />
                <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.3)" }}>5/6 FEEDS LIVE</span>
              </div>
              <div style={{ width: 1, height: 14, background: "rgba(255,255,255,0.08)" }} />
              {/* Models */}
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.58rem", color: "rgba(255,255,255,0.3)" }}>
                LSTM · XGBOOST · PROPHET · YOLOv8
              </div>
              <div style={{ width: 1, height: 14, background: "rgba(255,255,255,0.08)" }} />
              {/* Officer */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: 24, height: 24, borderRadius: "50%", background: "linear-gradient(135deg, #d97706, #f59e0b)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "#000", fontWeight: 700 }}>AO</div>
                <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.4)" }}>OFF. MEHTA</span>
              </div>
            </div>
          </header>

          {/* Panel area */}
          <main style={{ flex: 1, overflow: "auto", padding: "1.25rem 1.5rem" }}>
            <div className="gov-panel" key={activeSection}>
              {activeSection === "overview"    && <OverviewPanel zones={ZONES} alerts={ALERTS} setActiveSection={setActiveSection} />}
              {activeSection === "zones"       && <ZonesPanel zones={ZONES} />}
              {activeSection === "forecasting" && <ForecastingPanel />}
              {activeSection === "decisions"   && <DecisionSupportPanel />}
              {activeSection === "alerts"      && <AlertsPanel />}
              {activeSection === "cameras"     && <CamerasPanel />}
            </div>
          </main>

          {/* Status bar */}
          <footer style={{
            height: 28, flexShrink: 0,
            background: "rgba(8,12,20,0.98)",
            borderTop: "1px solid rgba(255,255,255,0.05)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "0 1.5rem",
          }}>
            <div style={{ display: "flex", gap: "2rem" }}>
              {[
                { label: "OpenAQ", ok: true },
                { label: "Open-Meteo", ok: true },
                { label: "YOLOv8 Pipeline", ok: true },
                { label: "TimescaleDB", ok: true },
                { label: "SHAP Engine", ok: true },
              ].map(s => (
                <div key={s.label} style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <span style={{ width: 4, height: 4, borderRadius: "50%", background: s.ok ? "#4ade80" : "#f87171", display: "inline-block" }} />
                  <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.2)" }}>{s.label}</span>
                </div>
              ))}
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: "0.55rem", color: "rgba(255,255,255,0.15)" }}>
              SmartUrban AI v1.0 · Docker · GitHub Actions CI/CD · © 2024 Univ. of Mumbai
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}