"use client";

import { useState, useEffect, useRef, JSX } from "react";

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */
interface AQILevel {
  label: string;
  color: string;
  glow: string;
  bg: string;
  advice: string;
}

interface Alert {
  id: number;
  zone: string;
  type: string;
  severity: "high" | "medium" | "low";
  time: string;
  icon: string;
}

interface ForecastPoint {
  hour: string;
  aqi: number;
  pm25: number;
}

interface WeatherStat {
  icon: string;
  label: string;
  value: string;
  unit: string;
}

/* ─────────────────────────────────────────────
   Constants & helpers
───────────────────────────────────────────── */
const AQI_LEVELS: Record<string, AQILevel> = {
  good:      { label: "Good",        color: "#4ade80", glow: "rgba(74,222,128,0.35)",  bg: "rgba(74,222,128,0.12)",  advice: "Air quality is satisfactory. Enjoy outdoor activities." },
  moderate:  { label: "Moderate",    color: "#facc15", glow: "rgba(250,204,21,0.35)",  bg: "rgba(250,204,21,0.12)",  advice: "Unusually sensitive people should consider limiting prolonged outdoor exertion." },
  sensitive: { label: "Unhealthy*",  color: "#fb923c", glow: "rgba(251,146,60,0.35)",  bg: "rgba(251,146,60,0.12)",  advice: "Members of sensitive groups may experience health effects." },
  unhealthy: { label: "Unhealthy",   color: "#f87171", glow: "rgba(248,113,113,0.35)", bg: "rgba(248,113,113,0.12)", advice: "Everyone may begin to experience health effects. Limit outdoor exertion." },
  hazardous: { label: "Hazardous",   color: "#c084fc", glow: "rgba(192,132,252,0.35)", bg: "rgba(192,132,252,0.12)", advice: "Health alert: everyone may experience serious health effects." },
};

const FORECAST_DATA: ForecastPoint[] = [
  { hour: "06", aqi: 44,  pm25: 15 },
  { hour: "07", aqi: 52,  pm25: 19 },
  { hour: "08", aqi: 61,  pm25: 23 },
  { hour: "09", aqi: 66,  pm25: 25 },
  { hour: "10", aqi: 58,  pm25: 21 },
  { hour: "11", aqi: 51,  pm25: 18 },
  { hour: "12", aqi: 47,  pm25: 16 },
  { hour: "13", aqi: 45,  pm25: 15 },
  { hour: "14", aqi: 43,  pm25: 14 },
  { hour: "15", aqi: 48,  pm25: 17 },
  { hour: "16", aqi: 56,  pm25: 20 },
  { hour: "17", aqi: 65,  pm25: 24 },
  { hour: "18", aqi: 71,  pm25: 27 },
  { hour: "19", aqi: 62,  pm25: 22 },
  { hour: "20", aqi: 50,  pm25: 18 },
  { hour: "21", aqi: 41,  pm25: 14 },
];

const ALERTS: Alert[] = [
  { id: 1, zone: "Andheri East",   type: "Subway Waterlogging",    severity: "high",   time: "2 min ago",  icon: "🌊" },
  { id: 2, zone: "Bandra West",    type: "Heavy Traffic Detected", severity: "medium", time: "8 min ago",  icon: "🚦" },
  { id: 3, zone: "Kurla Junction", type: "Drainage Overflow",      severity: "high",   time: "15 min ago", icon: "⚠️" },
  { id: 4, zone: "Dadar TT",       type: "Road Congestion — Hindmata", severity: "medium", time: "22 min ago", icon: "🚗" },
  { id: 5, zone: "Powai Lake",     type: "Air Quality Improved",   severity: "low",    time: "31 min ago", icon: "✅" },
];

const WEATHER_STATS: WeatherStat[] = [
  { icon: "🌡️", label: "Temperature", value: "27",  unit: "°C"   },
  { icon: "💧", label: "Humidity",     value: "87",  unit: "%"    },
  { icon: "💨", label: "Wind Speed",   value: "22",  unit: "km/h" },
  { icon: "👁️", label: "Visibility",   value: "2.6", unit: "km"   },
];

const TRAFFIC_ZONES = [
  { name: "Andheri East",   density: 96, vehicles: 940, status: "high"   },
  { name: "Bandra-Kurla",   density: 58, vehicles: 480, status: "medium" },
  { name: "Dadar",          density: 88, vehicles: 710, status: "high"   },
  { name: "Powai",          density: 29, vehicles: 260, status: "low"    },
  { name: "Malad West",     density: 46, vehicles: 380, status: "medium" },
  { name: "Chembur",        density: 64, vehicles: 520, status: "medium" },
];

function aqiToLevel(aqi: number): AQILevel {
  if (aqi <= 50)  return AQI_LEVELS.good;
  if (aqi <= 100) return AQI_LEVELS.moderate;
  if (aqi <= 150) return AQI_LEVELS.sensitive;
  if (aqi <= 200) return AQI_LEVELS.unhealthy;
  return AQI_LEVELS.hazardous;
}

function severityColor(s: Alert["severity"]): string {
  return s === "high" ? "#f87171" : s === "medium" ? "#fb923c" : "#4ade80";
}

function densityColor(d: number): string {
  if (d >= 80) return "#f87171";
  if (d >= 55) return "#fb923c";
  return "#4ade80";
}

/* ─────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────── */

/** Animated ring gauge for AQI */
function AQIRing({ value, level }: { value: number; level: AQILevel }) {
  const radius = 70;
  const stroke = 8;
  const norm = Math.min(value / 300, 1);
  const circ = 2 * Math.PI * radius;
  const dash = norm * circ * 0.75; // 270° sweep
  const gap  = circ - dash;

  return (
    <svg width={180} height={180} viewBox="0 0 180 180" style={{ overflow: "visible" }}>
      {/* track */}
      <circle
        cx={90} cy={90} r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth={stroke}
        strokeDasharray={`${circ * 0.75} ${circ}`}
        strokeDashoffset={circ * 0.125}
        strokeLinecap="round"
      />
      {/* value arc */}
      <circle
        cx={90} cy={90} r={radius}
        fill="none"
        stroke={level.color}
        strokeWidth={stroke}
        strokeDasharray={`${dash} ${gap}`}
        strokeDashoffset={circ * 0.125}
        strokeLinecap="round"
        style={{
          filter: `drop-shadow(0 0 8px ${level.color})`,
          transition: "stroke-dasharray 1s ease",
        }}
      />
      {/* value label */}
      <text x={90} y={84} textAnchor="middle" fill="#fff" fontSize={36} fontWeight={700} fontFamily="'Sora', sans-serif">
        {value}
      </text>
      <text x={90} y={104} textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize={11} fontFamily="'Sora', sans-serif">
        AQI
      </text>
      <text x={90} y={122} textAnchor="middle" fill={level.color} fontSize={13} fontWeight={600} fontFamily="'Sora', sans-serif">
        {level.label}
      </text>
    </svg>
  );
}

/** Mini sparkline for forecast chart */
function ForecastChart({ data }: { data: ForecastPoint[] }) {
  const W = 100, H = 60;
  const maxAqi = Math.max(...data.map(d => d.aqi));
  const minAqi = Math.min(...data.map(d => d.aqi));
  const px = (i: number) => (i / (data.length - 1)) * W;
  const py = (v: number) => H - ((v - minAqi) / (maxAqi - minAqi)) * (H - 8) - 4;

  const path = data.map((d, i) => `${i === 0 ? "M" : "L"}${px(i).toFixed(1)},${py(d.aqi).toFixed(1)}`).join(" ");
  const area = `${path} L${W},${H} L0,${H} Z`;

  const currentHour = new Date().getHours();
  const nearestIdx = data.reduce((best, d, i) =>
    Math.abs(parseInt(d.hour) - currentHour) < Math.abs(parseInt(data[best].hour) - currentHour) ? i : best, 0);

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ width: "100%", height: 120, display: "block" }}
      >
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#818cf8" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%"   stopColor="#4ade80" />
            <stop offset="40%"  stopColor="#facc15" />
            <stop offset="70%"  stopColor="#f87171" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#chartGrad)" />
        <path d={path} fill="none" stroke="url(#lineGrad)" strokeWidth={0.8} strokeLinecap="round" strokeLinejoin="round" />
        {/* current-hour marker */}
        <circle
          cx={px(nearestIdx)} cy={py(data[nearestIdx].aqi)}
          r={1.5} fill="#fff"
          style={{ filter: "drop-shadow(0 0 3px rgba(255,255,255,0.8))" }}
        />
      </svg>

      {/* Hour labels — shown every 2 */}
      <div style={{ display: "flex", justifyContent: "space-between", padding: "0 2px", marginTop: 4 }}>
        {data.filter((_, i) => i % 3 === 0).map(d => (
          <span key={d.hour} style={{ fontSize: "0.6rem", color: "rgba(255,255,255,0.35)", fontFamily: "'Sora',sans-serif" }}>
            {d.hour}:00
          </span>
        ))}
      </div>
    </div>
  );
}

/** Animated noise-level bars */
function NoiseBar({ label, db, color }: { label: string; db: number; color: string }) {
  const pct = Math.min((db - 30) / 70, 1) * 100;
  return (
    <div style={{ marginBottom: "0.85rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
        <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.6)", fontFamily: "'Sora',sans-serif" }}>{label}</span>
        <span style={{ fontSize: "0.75rem", color, fontWeight: 700, fontFamily: "'Sora',sans-serif" }}>{db} dB</span>
      </div>
      <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
        <div style={{
          height: "100%",
          width: `${pct}%`,
          background: `linear-gradient(90deg, rgba(255,255,255,0.3), ${color})`,
          borderRadius: 99,
          boxShadow: `0 0 8px ${color}`,
          transition: "width 1s ease",
        }} />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Glass card
───────────────────────────────────────────── */
function Glass({
    children,
    style = {},
    glow,
    className,
  }: {
    children: React.ReactNode;
    style?: React.CSSProperties;
    glow?: string;
    className?: string;
  }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.06)",
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      border: "1px solid rgba(255,255,255,0.12)",
      borderRadius: 20,
      padding: "1.5rem",
      position: "relative",
      overflow: "hidden",
      ...(glow ? { boxShadow: `0 0 40px -10px ${glow}` } : {}),
      ...style,
    }}>
      {/* inner top highlight */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 1,
        background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)",
        pointerEvents: "none",
      }} />
      {children}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
export default function CitizenPortal(): JSX.Element {
  const [liveAQI, setLiveAQI] = useState<number>(58);
  const [livePM25, setLivePM25] = useState<number>(21);
  const [noiseDb, setNoiseDb] = useState<number>(72);
  const [tick, setTick] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<"aqi" | "pm25">("aqi");
  const [lastUpdated, setLastUpdated] = useState<string>("just now");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* Simulate live data ticks */
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setLiveAQI(v => Math.max(25, Math.min(130, v + Math.round((Math.random() - 0.48) * 5))));
      setLivePM25(v => Math.max(5,  Math.min(50,  v + Math.round((Math.random() - 0.48) * 2))));
      setNoiseDb(v  => Math.max(45, Math.min(95,  v + Math.round((Math.random() - 0.48) * 3))));
      setTick(t => t + 1);
      setLastUpdated("just now");
    }, 4000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  /* Age the "last updated" label */
  useEffect(() => {
    const t = setTimeout(() => setLastUpdated("< 1 min ago"), 5000);
    return () => clearTimeout(t);
  }, [tick]);

  const level = aqiToLevel(liveAQI);

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap"
      />
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0b0717; }

        /* aurora blobs */
        @keyframes aurora1 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(40px,-30px) scale(1.08)} }
        @keyframes aurora2 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-30px,40px) scale(1.05)} }
        @keyframes aurora3 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(20px,20px) scale(0.95)} }

        @keyframes fadeSlideUp {
          from { opacity:0; transform:translateY(16px); }
          to   { opacity:1; transform:translateY(0); }
        }
        @keyframes pulseRing {
          0%,100%{ opacity:1; transform:scale(1); }
          50%    { opacity:0.5; transform:scale(1.06); }
        }
        @keyframes blink {
          0%,100%{ opacity:1; } 50%{ opacity:0.3; }
        }

        .portal-card { animation: fadeSlideUp 0.5s ease both; }
        .portal-card:nth-child(1)  { animation-delay: 0.05s; }
        .portal-card:nth-child(2)  { animation-delay: 0.10s; }
        .portal-card:nth-child(3)  { animation-delay: 0.15s; }
        .portal-card:nth-child(4)  { animation-delay: 0.20s; }
        .portal-card:nth-child(5)  { animation-delay: 0.25s; }
        .portal-card:nth-child(6)  { animation-delay: 0.30s; }

        .live-dot { animation: blink 2s infinite; }
        .pulse-ring { animation: pulseRing 3s ease-in-out infinite; }

        .tab-btn {
          padding: 0.35rem 0.9rem;
          border-radius: 99px;
          border: 1px solid transparent;
          background: transparent;
          color: rgba(255,255,255,0.45);
          font-size: 0.72rem;
          font-family: 'Sora', sans-serif;
          font-weight: 600;
          cursor: pointer;
          letter-spacing: 0.05em;
          transition: all 0.2s;
        }
        .tab-btn.active {
          background: rgba(255,255,255,0.12);
          border-color: rgba(255,255,255,0.2);
          color: #fff;
        }

        /* scrollbar */
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 99px; }

        @media (max-width: 768px) {
          .dashboard-grid { grid-template-columns: 1fr !important; }
          .top-bar-right { display: none !important; }
          .weather-grid { grid-template-columns: 1fr 1fr !important; }
          .traffic-cols { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 480px) {
          .weather-grid { grid-template-columns: 1fr 1fr !important; }
          .portal-shell { padding: 0.75rem !important; }
          .top-bar { padding: 0.75rem 1rem !important; }
        }
      `}</style>

      {/* ── Background ── */}
      <div style={{ minHeight: "100vh", background: "#0b0717", position: "relative", overflowX: "hidden" }}>

        {/* Aurora blobs */}
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
          <div style={{
            position: "absolute", top: "-15%", left: "-10%",
            width: 600, height: 600, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 70%)",
            animation: "aurora1 14s ease-in-out infinite",
          }} />
          <div style={{
            position: "absolute", bottom: "-10%", right: "-5%",
            width: 500, height: 500, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(168,85,247,0.18) 0%, transparent 70%)",
            animation: "aurora2 18s ease-in-out infinite",
          }} />
          <div style={{
            position: "absolute", top: "45%", left: "45%",
            width: 400, height: 400, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(56,189,248,0.10) 0%, transparent 70%)",
            animation: "aurora3 12s ease-in-out infinite",
          }} />
          {/* noise grain overlay */}
          <div style={{
            position: "absolute", inset: 0,
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E")`,
            opacity: 0.4,
          }} />
        </div>

        {/* ── Top bar ── */}
        <header style={{
          position: "sticky", top: 0, zIndex: 50,
          background: "rgba(11,7,23,0.7)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          padding: "0.85rem 1.75rem",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }} className="top-bar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1rem",
            }}>◈</div>
            <div>
              <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "0.95rem", color: "#fff", letterSpacing: "-0.01em" }}>
                SmartUrban AI
              </div>
              <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.65rem", color: "rgba(255,255,255,0.4)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Citizen Portal
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }} className="top-bar-right">
            {/* Location pill */}
            <div style={{
              display: "flex", alignItems: "center", gap: "0.4rem",
              background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 99, padding: "0.35rem 0.85rem",
            }}>
              <span style={{ fontSize: "0.8rem" }}>📍</span>
              <span style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.75rem", color: "rgba(255,255,255,0.7)" }}>Mumbai, MH</span>
            </div>
            {/* Live indicator */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <span className="live-dot" style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ade80", display: "inline-block" }} />
              <span style={{ fontFamily: "'Space Mono',monospace", fontSize: "0.65rem", color: "rgba(255,255,255,0.4)", letterSpacing: "0.05em" }}>
                LIVE · Updated {lastUpdated}
              </span>
            </div>
          </div>

          {/* mobile live badge */}
          <div style={{ display: "none" }} className="mobile-live">
            <span className="live-dot" style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ade80", display: "inline-block" }} />
          </div>
        </header>

        {/* ── Dashboard shell ── */}
        <main style={{ position: "relative", zIndex: 1, padding: "1.5rem 1.75rem", maxWidth: 1300, margin: "0 auto" }} className="portal-shell">

          {/* Section label */}
          <div style={{ marginBottom: "1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "1.4rem", color: "#fff", letterSpacing: "-0.02em" }}>
                Your Neighbourhood
              </div>
              <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.8rem", color: "rgba(255,255,255,0.4)", marginTop: 2 }}>
                Andheri East · Ward K-East · Real-time Environmental Data
              </div>
            </div>
            <div style={{ fontFamily: "'Space Mono',monospace", fontSize: "0.65rem", color: "rgba(255,255,255,0.25)", textAlign: "right" }}>
              {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}<br />
              {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
            </div>
          </div>

          {/* ═══════════════════════════════════
              GRID
          ═══════════════════════════════════ */}
          <div className="dashboard-grid" style={{
            display: "grid",
            gridTemplateColumns: "340px 1fr 1fr",
            gridTemplateRows: "auto auto auto",
            gap: "1rem",
          }}>

            {/* ── 1. AQI HERO (tall, spans 2 rows) ── */}
            <Glass
              className="portal-card"
              glow={level.glow}
              style={{ gridRow: "span 2", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", textAlign: "center" }}
            >
              {/* Header */}
              <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Air Quality Index
                </div>
                <span style={{ fontSize: "0.65rem", fontFamily: "'Space Mono',monospace", color: "rgba(255,255,255,0.25)" }}>OpenAQ</span>
              </div>

              {/* Glow pulse ring behind gauge */}
              <div style={{ position: "relative", margin: "0.5rem 0 1rem" }}>
                <div className="pulse-ring" style={{
                  position: "absolute", inset: -20,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, ${level.glow} 0%, transparent 70%)`,
                  pointerEvents: "none",
                }} />
                <AQIRing value={liveAQI} level={level} />
              </div>

              {/* Advice banner */}
              <div style={{
                width: "100%",
                background: level.bg,
                border: `1px solid ${level.color}33`,
                borderRadius: 12,
                padding: "0.75rem 1rem",
                marginBottom: "1rem",
              }}>
                <p style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.78rem", color: "rgba(255,255,255,0.7)", lineHeight: 1.5 }}>
                  {level.advice}
                </p>
              </div>

              {/* PM2.5 secondary metric */}
              <div style={{ width: "100%", background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "0.85rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.65rem", color: "rgba(255,255,255,0.4)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 2 }}>PM2.5</div>
                  <div style={{ fontFamily: "'Space Mono',monospace", fontSize: "1.5rem", color: "#fff", fontWeight: 700 }}>
                    {livePM25}
                    <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.4)", fontWeight: 400, marginLeft: 4 }}>µg/m³</span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.65rem", color: "rgba(255,255,255,0.4)", marginBottom: 2 }}>WHO limit</div>
                  <div style={{ fontFamily: "'Space Mono',monospace", fontSize: "0.8rem", color: livePM25 > 15 ? "#f87171" : "#4ade80" }}>
                    {livePM25 > 15 ? `${(livePM25 / 15).toFixed(1)}× over` : "Within limit"}
                  </div>
                </div>
              </div>
            </Glass>

            {/* ── 2. WEATHER ── */}
            <Glass className="portal-card" glow="rgba(56,189,248,0.2)">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Weather Now
                </div>
                <span style={{ fontSize: "0.65rem", fontFamily: "'Space Mono',monospace", color: "rgba(255,255,255,0.25)" }}>Open-Meteo</span>
              </div>

              {/* Main weather */}
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.25rem" }}>
                <div style={{ fontSize: "3rem" }}>🌤️</div>
                <div>
                  <div style={{ fontFamily: "'Space Mono',monospace", fontSize: "2.2rem", color: "#fff", lineHeight: 1 }}>29°</div>
                  <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.75rem", color: "rgba(255,255,255,0.4)", marginTop: 2 }}>Partly Cloudy · Feels 32°</div>
                </div>
              </div>

              {/* Stat grid */}
              <div className="weather-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "0.6rem" }}>
                {WEATHER_STATS.map(w => (
                  <div key={w.label} style={{
                    background: "rgba(255,255,255,0.05)",
                    borderRadius: 12,
                    padding: "0.65rem",
                    textAlign: "center",
                  }}>
                    <div style={{ fontSize: "1.1rem", marginBottom: 4 }}>{w.icon}</div>
                    <div style={{ fontFamily: "'Space Mono',monospace", fontSize: "0.85rem", color: "#38bdf8", fontWeight: 700 }}>
                      {w.value}<span style={{ fontSize: "0.6rem" }}>{w.unit}</span>
                    </div>
                    <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.58rem", color: "rgba(255,255,255,0.35)", marginTop: 2, letterSpacing: "0.05em" }}>
                      {w.label}
                    </div>
                  </div>
                ))}
              </div>
            </Glass>

            {/* ── 3. NOISE ── */}
            <Glass className="portal-card" glow="rgba(251,146,60,0.15)">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Noise Levels
                </div>
                <div style={{
                  fontFamily: "'Space Mono',monospace", fontSize: "1.3rem", color: noiseDb > 80 ? "#f87171" : noiseDb > 65 ? "#fb923c" : "#4ade80", fontWeight: 700
                }}>
                  {noiseDb} <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.4)" }}>dB</span>
                </div>
              </div>

              <NoiseBar label="Your Zone (Andheri E)" db={noiseDb}      color={noiseDb > 80 ? "#f87171" : noiseDb > 65 ? "#fb923c" : "#4ade80"} />
              <NoiseBar label="Bandra-Kurla Complex"  db={74}            color="#fb923c" />
              <NoiseBar label="Powai Lake Area"        db={52}            color="#4ade80" />
              <NoiseBar label="Dadar Station"          db={87}            color="#f87171" />
              <NoiseBar label="Malad West"             db={61}            color="#facc15" />

              <div style={{
                marginTop: "0.5rem",
                background: "rgba(255,255,255,0.04)",
                borderRadius: 10,
                padding: "0.5rem 0.75rem",
                display: "flex", alignItems: "center", gap: "0.5rem",
              }}>
                <span style={{ fontSize: "0.75rem" }}>ℹ️</span>
                <span style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.68rem", color: "rgba(255,255,255,0.4)" }}>
                  WHO safe limit: 53 dB (daytime)
                </span>
              </div>
            </Glass>

            {/* ── 4. HOURLY FORECAST ── */}
            <Glass className="portal-card" glow="rgba(129,140,248,0.2)" style={{ gridColumn: "2 / -1" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Hourly AQI Forecast
                </div>
                <div style={{ display: "flex", gap: "0.4rem" }}>
                  <button className={`tab-btn ${activeTab === "aqi" ? "active" : ""}`} onClick={() => setActiveTab("aqi")}>AQI</button>
                  <button className={`tab-btn ${activeTab === "pm25" ? "active" : ""}`} onClick={() => setActiveTab("pm25")}>PM2.5</button>
                </div>
              </div>

              <ForecastChart data={FORECAST_DATA} />

              {/* Peak warning */}
              <div style={{
                marginTop: "0.75rem",
                background: "rgba(248,113,113,0.08)",
                border: "1px solid rgba(248,113,113,0.2)",
                borderRadius: 10,
                padding: "0.5rem 0.85rem",
                display: "flex", alignItems: "center", gap: "0.5rem",
              }}>
                <span>⚠️</span>
                <span style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.72rem", color: "rgba(255,255,255,0.55)" }}>
                  Peak AQI expected at <strong style={{ color: "#facc15" }}>18:00 (~71)</strong>. Rain is keeping air quality moderate — watch for waterlogging on your commute instead.
                </span>
              </div>
            </Glass>

            {/* ── 5. TRAFFIC MAP ── */}
            <Glass className="portal-card" glow="rgba(74,222,128,0.12)">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Traffic Density
                </div>
                <span style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.65rem", color: "rgba(255,255,255,0.25)" }}>YOLOv8 · Live</span>
              </div>

              {/* Pseudo heatmap grid */}
              <div className="traffic-cols" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "1rem" }}>
                {TRAFFIC_ZONES.map(z => (
                  <div key={z.name} style={{
                    background: "rgba(255,255,255,0.04)",
                    borderRadius: 10,
                    padding: "0.65rem 0.75rem",
                    borderLeft: `3px solid ${densityColor(z.density)}`,
                  }}>
                    <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.7rem", color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>{z.name}</div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ fontFamily: "'Space Mono',monospace", fontSize: "1rem", color: densityColor(z.density), fontWeight: 700 }}>
                        {z.density}%
                      </div>
                      <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.62rem", color: "rgba(255,255,255,0.3)" }}>
                        {z.vehicles} veh/hr
                      </div>
                    </div>
                    {/* mini bar */}
                    <div style={{ marginTop: 6, height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 99 }}>
                      <div style={{ height: "100%", width: `${z.density}%`, background: densityColor(z.density), borderRadius: 99, boxShadow: `0 0 6px ${densityColor(z.density)}` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
                {[["#4ade80","Low (< 55%)"],["#fb923c","Medium (55–79%)"],["#f87171","High (≥ 80%)"]].map(([c,l]) => (
                  <div key={l} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: c, boxShadow: `0 0 6px ${c}` }} />
                    <span style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.6rem", color: "rgba(255,255,255,0.35)" }}>{l}</span>
                  </div>
                ))}
              </div>
            </Glass>

            {/* ── 6. ALERTS ── */}
            <Glass className="portal-card" glow="rgba(248,113,113,0.12)">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Nearby Zone Alerts
                </div>
                <div style={{
                  background: "rgba(248,113,113,0.15)", border: "1px solid rgba(248,113,113,0.3)",
                  borderRadius: 99, padding: "0.15rem 0.6rem",
                  fontFamily: "'Space Mono',monospace", fontSize: "0.65rem", color: "#f87171",
                }}>
                  {ALERTS.filter(a => a.severity === "high").length} active
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                {ALERTS.map(a => (
                  <div key={a.id} style={{
                    display: "flex", alignItems: "center", gap: "0.75rem",
                    background: "rgba(255,255,255,0.04)",
                    border: `1px solid ${severityColor(a.severity)}22`,
                    borderRadius: 12,
                    padding: "0.65rem 0.85rem",
                  }}>
                    <span style={{ fontSize: "1.1rem", flexShrink: 0 }}>{a.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.75rem", color: "rgba(255,255,255,0.8)", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {a.type}
                      </div>
                      <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.65rem", color: "rgba(255,255,255,0.35)" }}>
                        {a.zone}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{
                        background: `${severityColor(a.severity)}18`,
                        border: `1px solid ${severityColor(a.severity)}44`,
                        color: severityColor(a.severity),
                        borderRadius: 99, padding: "0.1rem 0.5rem",
                        fontFamily: "'Sora',sans-serif", fontSize: "0.6rem", fontWeight: 700,
                        textTransform: "uppercase", letterSpacing: "0.05em",
                        marginBottom: 3,
                      }}>
                        {a.severity}
                      </div>
                      <div style={{ fontFamily: "'Space Mono',monospace", fontSize: "0.6rem", color: "rgba(255,255,255,0.25)" }}>
                        {a.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Glass>

          </div>{/* end grid */}

          {/* Footer */}
          <div style={{
            marginTop: "1.5rem",
            textAlign: "center",
            fontFamily: "'Sora',sans-serif",
            fontSize: "0.65rem",
            color: "rgba(255,255,255,0.2)",
            paddingBottom: "1rem",
          }}>
            SmartUrban AI · Citizen Portal · Data sourced from OpenAQ, Open-Meteo & YOLOv8 CV Pipeline · © 2024 University of Mumbai
          </div>
        </main>
      </div>
    </>
  );
}