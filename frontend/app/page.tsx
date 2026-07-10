"use client";

import { useEffect, useRef, useState, CSSProperties, JSX } from "react";

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */

interface StyleMap {
  [key: string]: CSSProperties;
}

interface StatItem {
  num: string;
  label: string;
}

interface Module {
  icon: string;
  iconBg: string;
  title: string;
  desc: string;
  tags: string[];
}

interface Finding {
  val: string;
  label: string;
  color: string;
  gradient: string;
  desc: string;
}

interface TechItem {
  emoji: string;
  label: string;
}

interface ArchLayer {
  label: string;
  sub: string;
  color: string;
  bg: string;
  border: string;
}

interface ArchListItem {
  title: string;
  desc: string;
}

interface HypothesisRow {
  hyp: string;
  test: string;
  stat: string;
  p: string;
  dec: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/* ─────────────────────────────────────────────
   Styles
───────────────────────────────────────────── */

const S: StyleMap = {
  root: {
    fontFamily: "'DM Sans', sans-serif",
    background: "#020810",
    color: "#e8edf5",
    overflowX: "hidden",
    minHeight: "100vh",
  },
  /* NAV */
  nav: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "1.25rem 3rem",
    background: "rgba(2,8,16,0.7)",
    backdropFilter: "blur(14px)",
    borderBottom: "1px solid rgba(56,189,248,0.08)",
  },
  navLogo: {
    fontSize: "1.1rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    color: "#38bdf8",
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
  },
  navLinks: {
    display: "flex",
    gap: "2.5rem",
    listStyle: "none",
    margin: 0,
    padding: 0,
  },
  navLink: {
    fontSize: "0.8rem",
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: "#94a3b8",
    cursor: "pointer",
    transition: "color 0.2s",
    textDecoration: "none",
  },
  navBtn: {
    fontSize: "0.78rem",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    padding: "0.5rem 1.25rem",
    border: "1px solid #38bdf8",
    borderRadius: "4px",
    color: "#38bdf8",
    background: "transparent",
    cursor: "pointer",
    transition: "background 0.2s, color 0.2s",
  },
  /* HERO */
  hero: {
    position: "relative",
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "0 2rem",
    overflow: "hidden",
  },
  heroBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.5rem",
    background: "rgba(56,189,248,0.08)",
    border: "1px solid rgba(56,189,248,0.25)",
    borderRadius: "100px",
    padding: "0.35rem 1rem",
    fontSize: "0.72rem",
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: "#38bdf8",
    marginBottom: "2rem",
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#38bdf8",
    animation: "pulse 2s infinite",
  },
  heroTitle: {
    fontSize: "clamp(2.8rem, 7vw, 6rem)",
    fontFamily: "'DM Serif Display', serif",
    fontWeight: 400,
    lineHeight: 1.05,
    letterSpacing: "-0.02em",
    marginBottom: "1.5rem",
    maxWidth: "900px",
  },
  heroAccent: {
    background: "linear-gradient(135deg, #38bdf8 0%, #818cf8 50%, #e879f9 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  heroSub: {
    fontSize: "1.05rem",
    color: "#94a3b8",
    lineHeight: 1.7,
    maxWidth: "600px",
    marginBottom: "3rem",
  },
  heroCtas: {
    display: "flex",
    gap: "1rem",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  btnPrimary: {
    padding: "0.85rem 2rem",
    borderRadius: "6px",
    background: "linear-gradient(135deg, #0ea5e9, #6366f1)",
    color: "#fff",
    fontSize: "0.85rem",
    fontWeight: 600,
    letterSpacing: "0.05em",
    border: "none",
    cursor: "pointer",
    transition: "opacity 0.2s, transform 0.2s",
  },
  btnSecondary: {
    padding: "0.85rem 2rem",
    borderRadius: "6px",
    background: "transparent",
    color: "#e8edf5",
    fontSize: "0.85rem",
    fontWeight: 600,
    letterSpacing: "0.05em",
    border: "1px solid rgba(148,163,184,0.3)",
    cursor: "pointer",
    transition: "border-color 0.2s, color 0.2s",
  },
  /* GRID OVERLAY */
  gridOverlay: {
    position: "absolute",
    inset: 0,
    backgroundImage:
      "linear-gradient(rgba(56,189,248,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.04) 1px, transparent 1px)",
    backgroundSize: "60px 60px",
    pointerEvents: "none",
  },
  radialGlow: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%,-60%)",
    width: "900px",
    height: "900px",
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(56,189,248,0.07) 0%, rgba(99,102,241,0.05) 40%, transparent 70%)",
    pointerEvents: "none",
  },
  /* STATS STRIP */
  statsStrip: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "1px",
    background: "rgba(56,189,248,0.1)",
    borderTop: "1px solid rgba(56,189,248,0.1)",
    borderBottom: "1px solid rgba(56,189,248,0.1)",
  },
  statItem: {
    padding: "2.5rem 2rem",
    background: "#020810",
    textAlign: "center",
  },
  statNum: {
    fontSize: "2.4rem",
    fontFamily: "'DM Serif Display', serif",
    color: "#38bdf8",
    lineHeight: 1,
    marginBottom: "0.4rem",
  },
  statLabel: {
    fontSize: "0.72rem",
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: "#64748b",
  },
  /* SECTIONS */
  section: {
    padding: "7rem 3rem",
    maxWidth: "1200px",
    margin: "0 auto",
  },
  sectionLabel: {
    fontSize: "0.7rem",
    letterSpacing: "0.15em",
    textTransform: "uppercase",
    color: "#38bdf8",
    marginBottom: "1rem",
  },
  sectionTitle: {
    fontSize: "clamp(2rem, 4vw, 3rem)",
    fontFamily: "'DM Serif Display', serif",
    fontWeight: 400,
    lineHeight: 1.15,
    marginBottom: "1.25rem",
    letterSpacing: "-0.01em",
  },
  sectionSub: {
    fontSize: "1rem",
    color: "#94a3b8",
    lineHeight: 1.75,
    maxWidth: "560px",
  },
  /* MODULES GRID */
  modulesGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "1px",
    background: "rgba(56,189,248,0.08)",
    border: "1px solid rgba(56,189,248,0.08)",
    borderRadius: "12px",
    overflow: "hidden",
    marginTop: "4rem",
  },
  moduleCard: {
    background: "#020d1a",
    padding: "2.5rem",
    transition: "background 0.3s",
    cursor: "default",
  },
  moduleIcon: {
    width: 48,
    height: 48,
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "1.4rem",
    marginBottom: "1.5rem",
  },
  moduleTitle: {
    fontSize: "1.1rem",
    fontWeight: 700,
    marginBottom: "0.75rem",
    color: "#e2e8f0",
  },
  moduleDesc: {
    fontSize: "0.88rem",
    color: "#64748b",
    lineHeight: 1.7,
  },
  moduleTags: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.4rem",
    marginTop: "1.25rem",
  },
  tag: {
    fontSize: "0.65rem",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    padding: "0.25rem 0.6rem",
    borderRadius: "4px",
    border: "1px solid rgba(56,189,248,0.2)",
    color: "#38bdf8",
    background: "rgba(56,189,248,0.05)",
  },
  /* ARCHITECTURE */
  archRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "5rem",
    alignItems: "center",
    marginTop: "4rem",
  },
  archDiagram: {
    position: "relative",
    background: "rgba(56,189,248,0.03)",
    border: "1px solid rgba(56,189,248,0.1)",
    borderRadius: "12px",
    padding: "2rem",
    minHeight: "340px",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  archLayer: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    padding: "0.9rem 1.25rem",
    borderRadius: "8px",
    border: "1px solid",
    fontSize: "0.82rem",
    fontWeight: 600,
    letterSpacing: "0.04em",
  },
  archArrow: {
    textAlign: "center",
    color: "#334155",
    fontSize: "1.1rem",
    lineHeight: 1,
  },
  archList: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  archListItem: {
    display: "flex",
    gap: "1.25rem",
    alignItems: "flex-start",
  },
  archListNum: {
    width: 28,
    height: 28,
    borderRadius: "50%",
    border: "1px solid rgba(56,189,248,0.3)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "0.7rem",
    color: "#38bdf8",
    flexShrink: 0,
    marginTop: "2px",
  },
  archListText: {
    fontSize: "0.88rem",
    color: "#94a3b8",
    lineHeight: 1.65,
  },
  archListTitle: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: "#e2e8f0",
    marginBottom: "0.25rem",
  },
  /* FINDINGS */
  findingsGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1.5rem",
    marginTop: "4rem",
  },
  findingCard: {
    padding: "2rem",
    borderRadius: "10px",
    border: "1px solid rgba(56,189,248,0.1)",
    background: "rgba(56,189,248,0.02)",
    position: "relative",
    overflow: "hidden",
  },
  findingAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "2px",
  },
  findingVal: {
    fontSize: "2.2rem",
    fontFamily: "'DM Serif Display', serif",
    marginBottom: "0.4rem",
  },
  findingLabel: {
    fontSize: "0.78rem",
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    marginBottom: "0.75rem",
  },
  findingDesc: {
    fontSize: "0.85rem",
    color: "#64748b",
    lineHeight: 1.65,
  },
  /* TECH STACK */
  techGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(6, 1fr)",
    gap: "1px",
    background: "rgba(56,189,248,0.07)",
    border: "1px solid rgba(56,189,248,0.07)",
    borderRadius: "10px",
    overflow: "hidden",
    marginTop: "4rem",
  },
  techItem: {
    background: "#020d1a",
    padding: "1.75rem 1rem",
    textAlign: "center",
    fontSize: "0.75rem",
    color: "#64748b",
    letterSpacing: "0.05em",
    transition: "background 0.2s, color 0.2s",
    cursor: "default",
  },
  techEmoji: {
    fontSize: "1.6rem",
    display: "block",
    marginBottom: "0.5rem",
  },
  /* CTA */
  ctaSection: {
    padding: "6rem 3rem",
    textAlign: "center",
    position: "relative",
    overflow: "hidden",
  },
  ctaGlow: {
    position: "absolute",
    bottom: 0,
    left: "50%",
    transform: "translateX(-50%)",
    width: "600px",
    height: "300px",
    borderRadius: "50%",
    background: "radial-gradient(ellipse, rgba(56,189,248,0.06) 0%, transparent 70%)",
    pointerEvents: "none",
  },
  ctaTitle: {
    fontSize: "clamp(2rem, 5vw, 3.8rem)",
    fontFamily: "'DM Serif Display', serif",
    fontWeight: 400,
    lineHeight: 1.1,
    marginBottom: "1.25rem",
    letterSpacing: "-0.02em",
  },
  ctaSub: {
    fontSize: "1rem",
    color: "#64748b",
    marginBottom: "2.5rem",
  },
  /* FOOTER */
  footer: {
    borderTop: "1px solid rgba(56,189,248,0.08)",
    padding: "2rem 3rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: "0.75rem",
    color: "#334155",
  },
};

/* ─────────────────────────────────────────────
   Data
───────────────────────────────────────────── */

const STATS: StatItem[] = [
  { num: "3", label: "AI Models Benchmarked" },
  { num: "384", label: "Validated Urban Records" },
  { num: "p < 0.001", label: "Hypothesis Significance" },
  { num: "6", label: "Urban Variables Tracked" },
];

const MODULES: Module[] = [
  {
    icon: "🎯",
    iconBg: "rgba(56,189,248,0.12)",
    title: "AI Forecasting Engine",
    desc: "Three competing models — LSTM, XGBoost, and Facebook Prophet — are benchmarked on real-world AQI, traffic, and meteorological data. The best-performing model is live-deployed for continuous inference.",
    tags: ["LSTM", "XGBoost", "Prophet", "MAE · RMSE · MAPE"],
  },
  {
    icon: "📷",
    iconBg: "rgba(232,121,249,0.1)",
    title: "Computer Vision Pipeline",
    desc: "YOLOv8 processes urban video in real-time, classifying vehicles and estimating crowd density. CV-derived metrics are fed back into the forecasting engine as auxiliary predictive features.",
    tags: ["YOLOv8", "OpenCV", "UA-DETRAC", "Oxford Town Centre"],
  },
  {
    icon: "🗺️",
    iconBg: "rgba(129,140,248,0.1)",
    title: "Geospatial Web Dashboard",
    desc: "A full-stack React + FastAPI platform with Mapbox GL JS heatmaps. Dual interfaces for government officials and citizens, with live feeds, SHAP explanation panels, and zone-level risk scores.",
    tags: ["React", "FastAPI", "Mapbox GL JS", "SHAP · XAI"],
  },
];

const FINDINGS: Finding[] = [
  {
    val: "t = 19.13",
    label: "Rush-Hour Impact",
    color: "#38bdf8",
    gradient: "linear-gradient(90deg,#38bdf8,#6366f1)",
    desc: "AQI during peak hours (07–10 & 17–20) is 44.7% higher on average than off-peak — confirming time-of-day as a critical forecasting feature (p < 0.001).",
  },
  {
    val: "r = 0.578",
    label: "CV → AQI Correlation",
    color: "#e879f9",
    gradient: "linear-gradient(90deg,#818cf8,#e879f9)",
    desc: "Pearson correlation confirms a moderate-to-strong positive link between vehicle count and AQI — statistically validating the cross-module CV-to-Forecasting data flow.",
  },
  {
    val: "38.09 µg/m³",
    label: "Mean PM2.5",
    color: "#fb923c",
    gradient: "linear-gradient(90deg,#fb923c,#f43f5e)",
    desc: "Mean PM2.5 exceeds WHO annual exposure guidelines by 2.5×, establishing SmartUrban AI as a high-stakes, real-world relevant monitoring system.",
  },
  {
    val: "384 records",
    label: "Dataset (n)",
    color: "#34d399",
    gradient: "linear-gradient(90deg,#34d399,#06b6d4)",
    desc: "Cochran's formula–validated hourly dataset spanning 16 days across weekday/weekend and peak/off-peak conditions across all six urban variables.",
  },
];

const TECH: TechItem[] = [
  { emoji: "⚡", label: "Next.js / React" },
  { emoji: "🐍", label: "FastAPI" },
  { emoji: "🧠", label: "TensorFlow" },
  { emoji: "🗺️", label: "Mapbox GL" },
  { emoji: "🐳", label: "Docker" },
  { emoji: "🔍", label: "SHAP / XAI" },
  { emoji: "🗄️", label: "TimescaleDB" },
  { emoji: "📦", label: "MongoDB" },
  { emoji: "🤖", label: "YOLOv8" },
  { emoji: "📊", label: "XGBoost" },
  { emoji: "🔮", label: "Prophet" },
  { emoji: "⚙️", label: "GitHub Actions" },
];

const ARCH_LAYERS: (ArchLayer | null)[] = [
  {
    label: "Data Ingestion Layer",
    sub: "OpenAQ · Open-Meteo · UA-DETRAC",
    color: "#38bdf8",
    bg: "rgba(56,189,248,0.06)",
    border: "rgba(56,189,248,0.2)",
  },
  null,
  {
    label: "Computer Vision Pipeline",
    sub: "YOLOv8 · Vehicle Count · Crowd Density",
    color: "#e879f9",
    bg: "rgba(232,121,249,0.06)",
    border: "rgba(232,121,249,0.2)",
  },
  null,
  {
    label: "AI Forecasting Engine",
    sub: "LSTM · XGBoost · Prophet → Best Model",
    color: "#818cf8",
    bg: "rgba(129,140,248,0.06)",
    border: "rgba(129,140,248,0.2)",
  },
  null,
  {
    label: "SHAP Explainability Layer",
    sub: "Per-forecast feature-level justifications",
    color: "#fb923c",
    bg: "rgba(251,146,60,0.06)",
    border: "rgba(251,146,60,0.2)",
  },
  null,
  {
    label: "Geospatial Dashboard",
    sub: "Gov Dashboard · Citizen Portal · Mapbox",
    color: "#34d399",
    bg: "rgba(52,211,153,0.06)",
    border: "rgba(52,211,153,0.2)",
  },
];

const ARCH_LIST: ArchListItem[] = [
  {
    title: "Open Data Sources",
    desc: "Environmental, meteorological, and traffic video datasets sourced entirely from open APIs — ensuring academic reproducibility and zero licensing friction.",
  },
  {
    title: "Cross-Module Feature Flow",
    desc: "Vehicle counts extracted by YOLOv8 are directly passed as auxiliary inputs to the forecasting engine — a data dependency validated with r = 0.578.",
  },
  {
    title: "Explainability by Default",
    desc: "Every forecast is paired with SHAP values, surfacing per-feature contribution scores so civic officials can audit and trust AI recommendations.",
  },
  {
    title: "Dual-Interface Design",
    desc: "Government officials see zone-level risk scores, live alerts, and SHAP panels. Citizens see simple, localised AQI and traffic readings.",
  },
  {
    title: "Production-Grade Deployment",
    desc: "Containerised with Docker and continuously delivered via GitHub Actions CI/CD, making the platform replicable in any city context.",
  },
];

const HYPOTHESIS_ROWS: HypothesisRow[] = [
  {
    hyp: "H₁: Rush-hour AQI vs Off-peak",
    test: "Independent t-test",
    stat: "t = 19.13",
    p: "< 0.001",
    dec: "Reject H₀",
  },
  {
    hyp: "H₂: Vehicle Count → AQI",
    test: "Pearson Correlation",
    stat: "r = 0.578",
    p: "< 0.001",
    dec: "Reject H₀",
  },
];

/* ─────────────────────────────────────────────
   Component
───────────────────────────────────────────── */

export default function SmartUrbanLanding(): JSX.Element {
  const [scrolled, setScrolled] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /* Scroll listener */
  useEffect(() => {
    const onScroll = (): void => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Particle canvas */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf: number;

    const resize = (): void => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const pts: Particle[] = Array.from({ length: 55 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
    }));

    const draw = (): void => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      pts.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(56,189,248,0.35)";
        ctx.fill();
      });

      pts.forEach((a, i) => {
        pts.slice(i + 1).forEach((b) => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(56,189,248,${0.07 * (1 - d / 130)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      raf = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const scrollTo = (id: string): void => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {/* Google Fonts */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap"
      />
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
        .fade-up{animation:fadeUp 0.7s ease forwards}
        .module-card:hover{background:#061422!important}
        .tech-item:hover{background:#061422!important;color:#38bdf8!important}
        .btn-primary:hover{opacity:0.85;transform:translateY(-1px)}
        .btn-secondary:hover{border-color:#38bdf8!important;color:#38bdf8!important}
        .nav-link:hover{color:#e2e8f0!important}
        .nav-btn:hover{background:rgba(56,189,248,0.1)!important}
      `}</style>

      <div style={S.root}>
        {/* ── NAV ── */}
        <nav
          style={{
            ...S.nav,
            background: scrolled ? "rgba(2,8,16,0.92)" : "rgba(2,8,16,0.6)",
          }}
        >
          <div style={S.navLogo}>
            <span>◈</span> SmartUrban AI
          </div>
          <ul style={S.navLinks}>
            {(["modules", "architecture", "findings", "stack"] as const).map((s) => (
              <li key={s}>
                <a className="nav-link" style={S.navLink} onClick={() => scrollTo(s)}>
                  {s}
                </a>
              </li>
            ))}
          </ul>
          <button className="nav-btn" style={S.navBtn}>
            View Research →
          </button>
        </nav>

        {/* ── HERO ── */}
        <section style={S.hero}>
          <canvas
            ref={canvasRef}
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          />
          <div style={S.gridOverlay} />
          <div style={S.radialGlow} />

          <div className="fade-up" style={{ position: "relative", zIndex: 1 }}>
            <div style={S.heroBadge}>
              <span style={S.heroDot} />
              Research Paper · University of Mumbai
            </div>

            <h1 style={S.heroTitle}>
              Intelligent Urban <span style={S.heroAccent}>Monitoring</span>
              <br />& Decision Support
            </h1>

            <p style={S.heroSub}>
              SmartUrban AI unifies Computer Vision, multi-model AI forecasting,
              Explainable AI, and geospatial analytics into a single, real-time civic
              intelligence ecosystem.
            </p>

            <div style={S.heroCtas}>
              <button
                className="btn-primary"
                style={S.btnPrimary}
                onClick={() => scrollTo("modules")}
              >
                Explore the System
              </button>
              <button
                className="btn-secondary"
                style={S.btnSecondary}
                onClick={() => scrollTo("findings")}
              >
                View Findings
              </button>
            </div>
          </div>
        </section>

        {/* ── STATS STRIP ── */}
        <div style={S.statsStrip}>
          {STATS.map((s) => (
            <div key={s.label} style={S.statItem}>
              <div style={S.statNum}>{s.num}</div>
              <div style={S.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── MODULES ── */}
        <div id="modules" style={{ background: "#020810" }}>
          <div style={S.section}>
            <div style={S.sectionLabel}>System Architecture</div>
            <h2 style={S.sectionTitle}>
              Three Tightly Coupled
              <br />
              Intelligence Modules
            </h2>
            <p style={S.sectionSub}>
              Each module produces structured outputs that feed the next, creating a
              cross-modal data dependency that enhances prediction accuracy and depth.
            </p>

            <div style={S.modulesGrid}>
              {MODULES.map((m) => (
                <div key={m.title} className="module-card" style={S.moduleCard}>
                  <div style={{ ...S.moduleIcon, background: m.iconBg }}>{m.icon}</div>
                  <div style={S.moduleTitle}>{m.title}</div>
                  <p style={S.moduleDesc}>{m.desc}</p>
                  <div style={S.moduleTags}>
                    {m.tags.map((t) => (
                      <span key={t} style={S.tag}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── ARCHITECTURE ── */}
        <div id="architecture" style={{ background: "rgba(56,189,248,0.015)" }}>
          <div style={S.section}>
            <div style={S.sectionLabel}>System Design</div>
            <h2 style={S.sectionTitle}>
              End-to-End Platform
              <br />
              Architecture
            </h2>

            <div style={S.archRow}>
              {/* Layer diagram */}
              <div style={S.archDiagram}>
                {ARCH_LAYERS.map((layer, i) =>
                  layer === null ? (
                    <div key={`arrow-${i}`} style={S.archArrow}>
                      ↓
                    </div>
                  ) : (
                    <div
                      key={layer.label}
                      style={{
                        ...S.archLayer,
                        color: layer.color,
                        background: layer.bg,
                        borderColor: layer.border,
                      }}
                    >
                      <div>
                        <div>{layer.label}</div>
                        <div
                          style={{
                            fontSize: "0.68rem",
                            color: "#64748b",
                            fontWeight: 400,
                            marginTop: "2px",
                          }}
                        >
                          {layer.sub}
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>

              {/* Explanation list */}
              <div style={S.archList}>
                {ARCH_LIST.map((item, i) => (
                  <div key={item.title} style={S.archListItem}>
                    <div style={S.archListNum}>{i + 1}</div>
                    <div>
                      <div style={S.archListTitle}>{item.title}</div>
                      <div style={S.archListText}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── FINDINGS ── */}
        <div id="findings" style={{ background: "#020810" }}>
          <div style={S.section}>
            <div style={S.sectionLabel}>Empirical Results</div>
            <h2 style={S.sectionTitle}>
              Research Findings &<br />
              Statistical Validation
            </h2>
            <p style={S.sectionSub}>
              Both hypotheses were rejected at α = 0.05, providing a strong empirical
              foundation for the system&#39;s cross-module architecture.
            </p>

            <div style={S.findingsGrid}>
              {FINDINGS.map((f) => (
                <div key={f.label} style={S.findingCard}>
                  <div style={{ ...S.findingAccent, background: f.gradient }} />
                  <div style={{ ...S.findingVal, color: f.color }}>{f.val}</div>
                  <div style={{ ...S.findingLabel, color: f.color }}>{f.label}</div>
                  <p style={S.findingDesc}>{f.desc}</p>
                </div>
              ))}
            </div>

            {/* Hypothesis table */}
            <div
              style={{
                marginTop: "3rem",
                border: "1px solid rgba(56,189,248,0.1)",
                borderRadius: "10px",
                overflow: "hidden",
              }}
            >
              <table
                style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}
              >
                <thead>
                  <tr
                    style={{
                      background: "rgba(56,189,248,0.06)",
                      borderBottom: "1px solid rgba(56,189,248,0.1)",
                    }}
                  >
                    {(["Hypothesis", "Test", "Statistic", "p-value", "Decision"] as const).map(
                      (h) => (
                        <th
                          key={h}
                          style={{
                            padding: "1rem 1.25rem",
                            textAlign: "left",
                            color: "#64748b",
                            fontWeight: 600,
                            letterSpacing: "0.07em",
                            fontSize: "0.7rem",
                            textTransform: "uppercase",
                          }}
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {HYPOTHESIS_ROWS.map((row, i) => (
                    <tr
                      key={row.hyp}
                      style={{
                        borderTop: i > 0 ? "1px solid rgba(56,189,248,0.06)" : "none",
                      }}
                    >
                      <td style={{ padding: "1rem 1.25rem", color: "#94a3b8" }}>
                        {row.hyp}
                      </td>
                      <td style={{ padding: "1rem 1.25rem", color: "#64748b" }}>
                        {row.test}
                      </td>
                      <td
                        style={{
                          padding: "1rem 1.25rem",
                          color: "#38bdf8",
                          fontFamily: "monospace",
                        }}
                      >
                        {row.stat}
                      </td>
                      <td
                        style={{
                          padding: "1rem 1.25rem",
                          color: "#38bdf8",
                          fontFamily: "monospace",
                        }}
                      >
                        {row.p}
                      </td>
                      <td style={{ padding: "1rem 1.25rem" }}>
                        <span
                          style={{
                            background: "rgba(52,211,153,0.1)",
                            color: "#34d399",
                            padding: "0.2rem 0.65rem",
                            borderRadius: "4px",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            letterSpacing: "0.06em",
                          }}
                        >
                          {row.dec}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── TECH STACK ── */}
        <div id="stack" style={{ background: "rgba(56,189,248,0.015)" }}>
          <div style={S.section}>
            <div style={S.sectionLabel}>Technology Stack</div>
            <h2 style={S.sectionTitle}>
              Built on Open-Source,
              <br />
              Production-Grade Tools
            </h2>
            <p style={S.sectionSub}>
              Every component is open-access and containerised, ensuring full academic
              reproducibility and real-world deployability.
            </p>

            <div style={S.techGrid}>
              {TECH.map((t) => (
                <div key={t.label} className="tech-item" style={S.techItem}>
                  <span style={S.techEmoji}>{t.emoji}</span>
                  {t.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── CTA ── */}
        <div style={S.ctaSection}>
          <div style={S.ctaGlow} />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div style={S.sectionLabel}>University of Mumbai</div>
            <h2 style={S.ctaTitle}>
              Shifting Urban Governance
              <br />
              from <span style={S.heroAccent}>Reactive to Anticipatory</span>
            </h2>
            <p style={S.ctaSub}>
              Aditya Rajguru · Dr. Ahtesham Shaikh · N.G. Acharya &amp; D.K. Marathe College
            </p>
            <div
              style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}
            >
              <button className="btn-primary" style={S.btnPrimary}>
                Read the Paper
              </button>
              <button className="btn-secondary" style={S.btnSecondary}>
                GitHub Repository →
              </button>
            </div>
          </div>
        </div>

        {/* ── FOOTER ── */}
        <footer style={S.footer}>
          <div>◈ SmartUrban AI</div>
          <div>rajguru.aditya.25@gmail.com · shaikh.aa53@gmail.com</div>
          <div>© 2024 University of Mumbai</div>
        </footer>
      </div>
    </>
  );
}