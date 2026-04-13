import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft, AlertTriangle, X, GitCompare, BarChart2, ZoomIn, ZoomOut,
  RotateCcw, Info, Moon, Activity, Heart, Brain, Shield,
} from 'lucide-react';

// ─── Layout Constants ────────────────────────────────────────────────────────
const LW = 116;        // label column width (px)
const PAD_R = 14;      // right padding
const SVG_PAD_T = 10;

// Layer Y origins + heights (content only, labels are embedded)
const ALERT_Y   = SVG_PAD_T;  const ALERT_H   = 24;
const RISK_Y    = ALERT_Y  + ALERT_H   + 10; const RISK_H    = 120;
const SLEEP_Y   = RISK_Y   + RISK_H    + 10; const SLEEP_H   = 78;
const ACTIVITY_Y = SLEEP_Y + SLEEP_H   + 10; const ACTIVITY_H = 58;
const PHYSIO_Y  = ACTIVITY_Y + ACTIVITY_H + 10; const PHYSIO_H  = 96;
const BEHAVIOR_Y = PHYSIO_Y + PHYSIO_H  + 10; const BEHAVIOR_H = 68;
const XAXIS_Y   = BEHAVIOR_Y + BEHAVIOR_H + 10; const XAXIS_H = 28;
const TOTAL_H   = XAXIS_Y + XAXIS_H;

// ─── Types ───────────────────────────────────────────────────────────────────
interface DayData {
  idx: number;
  label: string;   // "Mar 15"
  dow: string;     // "Mon"
  riskScore: number;   riskPrev: number;
  sleep: number;       sleepBL: number;
  act: number[];       actBL: number;  // 4 segments 0-100
  hr: number;          hrBL: number;
  hrv: number;         hrvBL: number;
  beh: number;         behBL: number;  // behavior 0-100
}

interface AlertEvent { day: number; level: 'red'|'yellow'; msg: string; detail: string; id: string; }
interface Annotation { startDay: number; endDay: number; text: string; layerY: number; color: string; }

// ─── Seeded RNG ───────────────────────────────────────────────────────────────
function mkRng(seed: number) {
  let s = seed >>> 0;
  return () => { s = Math.imul(s ^ (s >>> 13), s | 7) >>> 0; return s / 0xffffffff; };
}

// ─── Data Generation ─────────────────────────────────────────────────────────
function generateDays(): DayData[] {
  const rng = mkRng(0xdeadbeef);
  const n = () => rng() - 0.5;
  const days: DayData[] = [];
  const base = new Date('2026-03-14');

  for (let i = 0; i < 30; i++) {
    const d = new Date(base); d.setDate(d.getDate() + i);
    const mon = d.toLocaleString('en', { month: 'short' });
    const label = `${mon} ${d.getDate()}`;
    const dow = d.toLocaleString('en', { weekday: 'short' });

    // Clinical narrative: stable → early warning → warning → crisis → recovery
    let risk: number, sl: number, actB: number, hr: number, hrv: number, beh: number;

    if (i <= 7) {              // STABLE
      risk = 22 + rng()*10;  sl = 7.2 + rng()*0.7; actB = 65 + rng()*12;
      hr = 68 + rng()*4;     hrv = 52 + rng()*7;   beh = 44 + rng()*14;
    } else if (i <= 12) {     // EARLY WARNING
      const t = (i-8)/4;
      risk = 22+t*28+n()*7;  sl = 7.2-t*1.3+n()*0.5;  actB = 65-t*18+n()*8;
      hr = 68+t*9+n()*3;     hrv = 52-t*12+n()*5;      beh = 44+t*28+n()*9;
    } else if (i <= 17) {     // WARNING
      const t = (i-13)/4;
      risk = 50+t*22+n()*7;  sl = 5.9-t*1.4+n()*0.6;  actB = 47-t*18+n()*7;
      hr = 77+t*11+n()*4;    hrv = 40-t*10+n()*4;      beh = 72+t*14+n()*7;
    } else if (i <= 22) {     // CRISIS
      const t = (i-18)/4;
      const p = Math.sin(t*Math.PI);
      risk = 72+p*21+n()*5;  sl = 4.5-t*0.9+n()*0.7;  actB = 29-p*10+n()*7;
      hr = 88+p*9+n()*4;     hrv = 30-p*9+n()*3;       beh = 86+p*11+n()*5;
    } else {                   // RECOVERY
      const t = (i-23)/6;
      risk = 93-t*44+n()*7;  sl = 3.6+t*3.4+n()*0.6;  actB = 22+t*38+n()*9;
      hr = 94-t*21+n()*4;    hrv = 23+t*19+n()*4;      beh = 90-t*36+n()*7;
    }

    // Previous episode (slightly worse peak, same cadence)
    let riskPrev: number;
    if (i<=7)       riskPrev = 18+rng()*8;
    else if (i<=12) riskPrev = 18+((i-8)/4)*37+n()*6;
    else if (i<=17) riskPrev = 55+((i-13)/4)*30+n()*6;
    else if (i<=22) riskPrev = 85+Math.sin(((i-18)/4)*Math.PI)*13+n()*5;
    else            riskPrev = 98-((i-23)/6)*58+n()*5;

    const clamp = (v:number,lo:number,hi:number) => Math.min(hi,Math.max(lo,v));
    const aBase = clamp(actB,0,100);
    const act = [
      clamp(aBase*1.25+n()*15,0,100),
      clamp(aBase*1.40+n()*15,0,100),
      clamp(aBase*0.85+n()*12,0,100),
      clamp(aBase*0.22+n()*10,0,100),
    ];

    days.push({
      idx: i, label, dow,
      riskScore: clamp(risk,0,100), riskPrev: clamp(riskPrev,0,100),
      sleep: clamp(sl,0,11),        sleepBL: 7.5,
      act,                           actBL: 65,
      hr: clamp(hr,50,140),          hrBL: 70,
      hrv: clamp(hrv,8,80),          hrvBL: 52,
      beh: clamp(beh,0,100),         behBL: 50,
    });
  }
  return days;
}

const ALL_DAYS: DayData[] = generateDays();

const ALERT_EVENTS: AlertEvent[] = [
  { id:'a1', day:12, level:'yellow', msg:'Sleep below threshold',    detail:'Sleep duration dropped to 5.9h (↓22% from 7.5h baseline). Trend indicates progressive insomnia. Consider sleep hygiene review.' },
  { id:'a2', day:15, level:'yellow', msg:'Activity −42% baseline',   detail:'GPS and accelerometry show patient rarely leaving home. Step count 1,100/day vs baseline 4,800. Social withdrawal confirmed.' },
  { id:'a3', day:17, level:'yellow', msg:'HR elevated + poor sleep', detail:'Resting HR 18% above baseline (86bpm vs 70bpm). Sleep efficacy fragmented: only 3.4h restorative sleep. Cortisol elevation suspected.' },
  { id:'a4', day:19, level:'red',    msg:'Multi-indicator critical', detail:'Risk Score 88. Sleep 3.1h, activity 76% below baseline, tachycardia pattern (91bpm). HRV at 22ms (↓58%). Emergency clinical review recommended.' },
  { id:'a5', day:21, level:'red',    msg:'Crisis peak — all critical', detail:'Risk Score 93. All five signal domains in critical range. Auto-escalation triggered. Patient unreachable via phone at 14:02. On-call psychiatrist notified.' },
];

const ANNOTATIONS: Annotation[] = [
  { startDay:13, endDay:18, text:'Sleep <5h for 5 consecutive days', layerY: SLEEP_Y,    color:'#f59e0b' },
  { startDay:18, endDay:22, text:'Activity 72% below baseline',      layerY: ACTIVITY_Y, color:'#ef4444' },
  { startDay:19, endDay:21, text:'Tachycardia pattern (HR +28%)',    layerY: PHYSIO_Y,   color:'#ef4444' },
];

// ─── Utility ──────────────────────────────────────────────────────────────────
function toY(layerY: number, layerH: number, v: number, lo: number, hi: number) {
  return layerY + layerH - ((v - lo) / (hi - lo)) * layerH;
}

function smoothPath(pts: [number,number][]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i-1], [cx, cy] = pts[i];
    const dx = (cx - px) / 2.8;
    d += ` C ${(px+dx).toFixed(1)} ${py.toFixed(1)} ${(cx-dx).toFixed(1)} ${cy.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
  }
  return d;
}

function areaPath(pts: [number,number][], layerY: number, layerH: number): string {
  if (pts.length < 2) return '';
  const base = layerY + layerH;
  let d = `M ${pts[0][0].toFixed(1)} ${base}`;
  d += ` L ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i-1], [cx, cy] = pts[i];
    const dx = (cx - px) / 2.8;
    d += ` C ${(px+dx).toFixed(1)} ${py.toFixed(1)} ${(cx-dx).toFixed(1)} ${cy.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
  }
  d += ` L ${pts[pts.length-1][0].toFixed(1)} ${base} Z`;
  return d;
}

function activityColor(v: number): string {
  // Clinical blue scale: low → white-ish, high → deep navy
  if (v < 10) return '#f8faff';
  if (v < 25) return '#dbeafe';
  if (v < 45) return '#93c5fd';
  if (v < 65) return '#3b82f6';
  if (v < 82) return '#1d4ed8';
  return '#1e3a8a';
}

function devLabel(current: number, baseline: number, unit: string): string {
  const dev = ((current - baseline) / baseline * 100);
  const sign = dev >= 0 ? '+' : '';
  return `${current.toFixed(1)}${unit} (${sign}${dev.toFixed(0)}%)`;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function ClinicalTimeline() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [chartW, setChartW] = useState(800);
  const [visRange, setVisRange] = useState<[number,number]>([0, 29]);
  const [hovDay, setHovDay] = useState<number|null>(null);
  const [selectedAlert, setSelectedAlert] = useState<AlertEvent|null>(null);
  const [normalized, setNormalized] = useState(false);
  const [showPrev, setShowPrev] = useState(false);
  const [showAnnot, setShowAnnot] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startRange: [number,number]; cellW: number }>({ startX:0, startRange:[0,29], cellW:30 });

  // Track container width
  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        setChartW(Math.max(400, containerRef.current.offsetWidth - LW - PAD_R - 2));
      }
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Derived geometry
  const visCount = visRange[1] - visRange[0] + 1;
  const cellW = chartW / visCount;
  const toX = useCallback((idx: number) => LW + (idx - visRange[0]) * cellW + cellW / 2, [visRange, cellW]);

  const visibleDays = useMemo(
    () => ALL_DAYS.slice(visRange[0], visRange[1]+1),
    [visRange]
  );

  // Normalized transformation
  const norm = useCallback((val: number, baseline: number) => {
    return ((val - baseline) / baseline) * 100;
  }, []);

  // Zoom with wheel
  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseXInChart = e.clientX - rect.left - LW;
    const frac = Math.max(0, Math.min(1, mouseXInChart / chartW));

    const delta = e.deltaY > 0 ? 2 : -2; // positive = zoom out
    const newCount = Math.max(7, Math.min(30, visCount + delta));
    const anchor = visRange[0] + frac * visCount; // day index under cursor
    let newStart = Math.round(anchor - frac * newCount);
    newStart = Math.max(0, Math.min(30 - newCount, newStart));
    const newEnd = newStart + newCount - 1;
    setVisRange([newStart, newEnd]);
  }, [visCount, visRange, chartW]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // Pan with drag
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragRef.current = { startX: e.clientX, startRange: visRange, cellW };
  }, [visRange, cellW]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      const dx = e.clientX - dragRef.current.startX;
      const daysDelta = -Math.round(dx / dragRef.current.cellW);
      const [s0] = dragRef.current.startRange;
      const newStart = Math.max(0, Math.min(30 - visCount, s0 + daysDelta));
      setVisRange([newStart, newStart + visCount - 1]);
    }

    // Hover day
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xInChart = e.clientX - rect.left - LW;
    const idx = Math.floor(xInChart / cellW) + visRange[0];
    setHovDay((idx >= 0 && idx < 30) ? idx : null);
  }, [isDragging, visCount, visRange, cellW]);

  const handleMouseUp = () => setIsDragging(false);
  const handleMouseLeave = () => { setIsDragging(false); setHovDay(null); };

  const resetZoom = () => setVisRange([0, 29]);
  const zoomIn = () => {
    const newCount = Math.max(7, visCount - 4);
    const center = Math.round((visRange[0] + visRange[1]) / 2);
    const newStart = Math.max(0, Math.min(30 - newCount, center - Math.floor(newCount/2)));
    setVisRange([newStart, newStart + newCount - 1]);
  };
  const zoomOut = () => {
    const newCount = Math.min(30, visCount + 4);
    const center = Math.round((visRange[0] + visRange[1]) / 2);
    const newStart = Math.max(0, Math.min(30 - newCount, center - Math.floor(newCount/2)));
    setVisRange([newStart, newStart + newCount - 1]);
  };

  // Build Risk path points
  const riskPts = useMemo<[number,number][]>(() =>
    visibleDays.map(d => [toX(d.idx), toY(RISK_Y, RISK_H, d.riskScore, 0, 100)]),
    [visibleDays, toX]
  );
  const riskPrevPts = useMemo<[number,number][]>(() =>
    visibleDays.map(d => [toX(d.idx), toY(RISK_Y, RISK_H, d.riskPrev, 0, 100)]),
    [visibleDays, toX]
  );

  // Physiology paths
  const hrPts = useMemo<[number,number][]>(() =>
    visibleDays.map(d => [toX(d.idx), toY(PHYSIO_Y, PHYSIO_H, d.hr, 45, 130)]),
    [visibleDays, toX]
  );
  const hrvPts = useMemo<[number,number][]>(() =>
    visibleDays.map(d => [toX(d.idx), toY(PHYSIO_Y, PHYSIO_H, d.hrv, 5, 80)]),
    [visibleDays, toX]
  );
  const hrBLY = toY(PHYSIO_Y, PHYSIO_H, 70, 45, 130);
  const hrvBLY = toY(PHYSIO_Y, PHYSIO_H, 52, 5, 80);

  // Behavior path
  const behPts = useMemo<[number,number][]>(() =>
    visibleDays.map(d => [toX(d.idx), toY(BEHAVIOR_Y, BEHAVIOR_H, d.beh, 0, 120)]),
    [visibleDays, toX]
  );

  // Hovered day data
  const hovData = hovDay !== null ? ALL_DAYS[hovDay] : null;

  // Alert events in visible range
  const visAlerts = ALERT_EVENTS.filter(a => a.day >= visRange[0] && a.day <= visRange[1]);

  // Annotations in visible range
  const visAnnot = showAnnot
    ? ANNOTATIONS.filter(a => a.endDay >= visRange[0] && a.startDay <= visRange[1])
    : [];

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      {/* ── Top Bar ── */}
      <header className="bg-slate-900 border-b border-slate-700 px-5 h-14 flex items-center justify-between shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-blue-500 rounded flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="text-white tracking-tight" style={{ fontSize: '15px', fontWeight: 600 }}>Sentinel AI</span>
          </div>
          <div className="h-4 w-px bg-slate-700" />
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200 transition-colors"
            style={{ fontSize: '12px' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Alert Center
          </button>
          <div className="h-4 w-px bg-slate-700" />
          <span className="text-slate-300" style={{ fontSize: '12px', fontWeight: 500 }}>Clinical Timeline — Emma Williams</span>
        </div>

        {/* Patient badge */}
        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded px-3 py-1.5">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-slate-200" style={{ fontSize: '12px' }}>P-10041 · Emma Williams · 34y · Bipolar I</span>
        </div>
      </header>

      {/* ── Control Bar ── */}
      <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex items-center gap-3 shrink-0">
        {/* Zoom controls */}
        <div className="flex items-center gap-1 bg-slate-100 rounded p-0.5">
          <button onClick={zoomIn}  className="w-7 h-7 flex items-center justify-center rounded hover:bg-white text-slate-600 transition-colors" title="Zoom in"><ZoomIn className="w-3.5 h-3.5" /></button>
          <button onClick={zoomOut} className="w-7 h-7 flex items-center justify-center rounded hover:bg-white text-slate-600 transition-colors" title="Zoom out"><ZoomOut className="w-3.5 h-3.5" /></button>
          <button onClick={resetZoom} className="w-7 h-7 flex items-center justify-center rounded hover:bg-white text-slate-600 transition-colors" title="Reset zoom"><RotateCcw className="w-3 h-3" /></button>
        </div>

        <div className="h-4 w-px bg-slate-200" />

        {/* Viewing range */}
        <span className="text-slate-500" style={{ fontSize: '11px' }}>
          {ALL_DAYS[visRange[0]]?.label} — {ALL_DAYS[visRange[1]]?.label}
          &nbsp;·&nbsp;{visCount} days
        </span>

        <div className="ml-auto flex items-center gap-2">
          {/* Normalized toggle */}
          <button
            onClick={() => setNormalized(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs transition-all ${normalized ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'}`}
          >
            <BarChart2 className="w-3 h-3" />
            {normalized ? '% Deviation' : 'Raw Values'}
          </button>

          {/* Prev episode toggle */}
          <button
            onClick={() => setShowPrev(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs transition-all ${showPrev ? 'bg-slate-700 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'}`}
          >
            <GitCompare className="w-3 h-3" />
            Prior Episode
          </button>

          {/* Annotations toggle */}
          <button
            onClick={() => setShowAnnot(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs transition-all ${showAnnot ? 'bg-amber-50 border-amber-300 text-amber-700' : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'}`}
          >
            <Info className="w-3 h-3" />
            Annotations
          </button>
        </div>
      </div>

      {/* ── Main Area ── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="p-4">

          {/* Chart container */}
          <div
            ref={containerRef}
            className="bg-white rounded border border-slate-200 relative select-none"
            style={{ cursor: isDragging ? 'grabbing' : 'crosshair' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
          >
            <svg
              ref={svgRef}
              width="100%"
              height={TOTAL_H}
              style={{ display: 'block' }}
            >
              {/* ── Definitions ── */}
              <defs>
                <clipPath id="chartClip">
                  <rect x={LW} y={0} width={chartW} height={TOTAL_H} />
                </clipPath>
              </defs>

              {/* ── Layer labels (left column) ── */}
              <LayerLabels />

              {/* ── Grid & Separators (clipped to chart area) ── */}
              <g clipPath="url(#chartClip)">
                {/* Vertical day grid lines */}
                {visibleDays.map(d => (
                  <line
                    key={d.idx}
                    x1={toX(d.idx) - cellW/2} y1={RISK_Y} x2={toX(d.idx) - cellW/2} y2={XAXIS_Y}
                    stroke="#f1f5f9" strokeWidth={1}
                  />
                ))}

                {/* Highlight weekend columns */}
                {visibleDays.filter(d => d.dow==='Sat'||d.dow==='Sun').map(d => (
                  <rect key={d.idx} x={toX(d.idx)-cellW/2} y={RISK_Y} width={cellW} height={XAXIS_Y-RISK_Y} fill="#f8fafc" />
                ))}

                {/* Hovered day column */}
                {hovDay !== null && hovDay >= visRange[0] && hovDay <= visRange[1] && (
                  <rect
                    x={toX(hovDay)-cellW/2} y={RISK_Y}
                    width={cellW} height={XAXIS_Y-RISK_Y}
                    fill="rgba(59,130,246,0.05)"
                  />
                )}

                {/* ── ALERT MARKERS ROW ── */}
                <g>
                  {/* Row background */}
                  <rect x={LW} y={ALERT_Y} width={chartW} height={ALERT_H} fill="#fafafa" />
                  <line x1={LW} y1={ALERT_Y+ALERT_H} x2={LW+chartW} y2={ALERT_Y+ALERT_H} stroke="#e2e8f0" strokeWidth={1} />

                  {visAlerts.map(a => {
                    const cx = toX(a.day);
                    const cy = ALERT_Y + ALERT_H/2;
                    const isRed = a.level === 'red';
                    return (
                      <g
                        key={a.id}
                        style={{ cursor: 'pointer' }}
                        onClick={(e) => { e.stopPropagation(); setSelectedAlert(a); }}
                      >
                        {/* Diamond shape */}
                        <polygon
                          points={`${cx},${cy-9} ${cx+7},${cy} ${cx},${cy+9} ${cx-7},${cy}`}
                          fill={isRed ? '#ef4444' : '#f59e0b'}
                          stroke="white" strokeWidth={1.5}
                        />
                        {/* Vertical line to X axis */}
                        <line x1={cx} y1={ALERT_Y+ALERT_H} x2={cx} y2={XAXIS_Y} stroke={isRed?'#ef4444':'#f59e0b'} strokeWidth={1} strokeDasharray="2 3" opacity={0.4} />
                      </g>
                    );
                  })}
                </g>

                {/* ── RISK SCORE LAYER ── */}
                <g>
                  {/* Background zones */}
                  <rect x={LW} y={toY(RISK_Y,RISK_H,100,0,100)} width={chartW} height={toY(RISK_Y,RISK_H,70,0,100)-toY(RISK_Y,RISK_H,100,0,100)} fill="rgba(239,68,68,0.07)" />
                  <rect x={LW} y={toY(RISK_Y,RISK_H,70,0,100)} width={chartW} height={toY(RISK_Y,RISK_H,40,0,100)-toY(RISK_Y,RISK_H,70,0,100)} fill="rgba(245,158,11,0.07)" />
                  <rect x={LW} y={toY(RISK_Y,RISK_H,40,0,100)} width={chartW} height={toY(RISK_Y,RISK_H,0,0,100)-toY(RISK_Y,RISK_H,40,0,100)} fill="rgba(34,197,94,0.07)" />

                  {/* Zone threshold lines */}
                  {[40, 70].map(v => (
                    <line key={v} x1={LW} y1={toY(RISK_Y,RISK_H,v,0,100)} x2={LW+chartW} y2={toY(RISK_Y,RISK_H,v,0,100)}
                      stroke={v===70?'#ef4444':'#f59e0b'} strokeWidth={1} strokeDasharray="3 4" opacity={0.5} />
                  ))}

                  {/* Zone labels */}
                  <text x={LW+6} y={toY(RISK_Y,RISK_H,85,0,100)+4} fill="#ef4444" fontSize={8} opacity={0.7} fontWeight={600}>CRITICAL</text>
                  <text x={LW+6} y={toY(RISK_Y,RISK_H,55,0,100)+4} fill="#d97706" fontSize={8} opacity={0.7} fontWeight={600}>WARNING</text>
                  <text x={LW+6} y={toY(RISK_Y,RISK_H,20,0,100)+4} fill="#16a34a" fontSize={8} opacity={0.7} fontWeight={600}>STABLE</text>

                  {/* Previous episode overlay */}
                  {showPrev && riskPrevPts.length > 1 && (
                    <path d={smoothPath(riskPrevPts)} fill="none" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 3" opacity={0.7} />
                  )}

                  {/* Area fill */}
                  {riskPts.length > 1 && (
                    <path d={areaPath(riskPts, RISK_Y, RISK_H)} fill="#1e40af" fillOpacity={0.08} />
                  )}

                  {/* Risk line */}
                  {riskPts.length > 1 && (
                    <path d={smoothPath(riskPts)} fill="none" stroke="#1e40af" strokeWidth={2} strokeLinejoin="round" />
                  )}

                  {/* Data point dots */}
                  {visibleDays.map(d => {
                    const x = toX(d.idx), y = toY(RISK_Y,RISK_H,d.riskScore,0,100);
                    const isHov = d.idx === hovDay;
                    return isHov ? (
                      <circle key={d.idx} cx={x} cy={y} r={4} fill="#1e40af" stroke="white" strokeWidth={1.5} />
                    ) : null;
                  })}

                  {/* Y-axis ticks */}
                  {[0,25,50,75,100].map(v => (
                    <text key={v} x={LW-5} y={toY(RISK_Y,RISK_H,v,0,100)+4} textAnchor="end" fontSize={8} fill="#94a3b8">{v}</text>
                  ))}
                </g>

                {/* ── SLEEP LAYER ── */}
                <g>
                  <line x1={LW} y1={SLEEP_Y} x2={LW+chartW} y2={SLEEP_Y} stroke="#e2e8f0" strokeWidth={1} />

                  {/* Baseline */}
                  <line x1={LW} y1={toY(SLEEP_Y,SLEEP_H,7.5,0,11)} x2={LW+chartW} y2={toY(SLEEP_Y,SLEEP_H,7.5,0,11)}
                    stroke="#64748b" strokeWidth={1} strokeDasharray="3 4" opacity={0.5} />

                  {/* Bars */}
                  {visibleDays.map(d => {
                    const isAbnormal = d.sleep < 5.5 || d.sleep > 10;
                    const x = toX(d.idx) - Math.min(cellW*0.35, 10);
                    const barW = Math.min(cellW*0.7, 20);
                    const y = toY(SLEEP_Y,SLEEP_H,d.sleep,0,11);
                    const barH = (SLEEP_Y+SLEEP_H) - y;
                    return (
                      <rect key={d.idx} x={x} y={y} width={barW} height={barH}
                        fill={isAbnormal ? '#f59e0b' : '#64748b'}
                        fillOpacity={0.7}
                        rx={1}
                      />
                    );
                  })}

                  {/* Abnormal highlight glow */}
                  {visibleDays.filter(d => d.sleep < 5.5).map(d => (
                    <rect key={d.idx} x={toX(d.idx)-cellW/2} y={SLEEP_Y} width={cellW} height={SLEEP_H}
                      fill="rgba(245,158,11,0.06)" />
                  ))}

                  {/* Y ticks */}
                  {[0,4,8,11].map(v => (
                    <text key={v} x={LW-5} y={toY(SLEEP_Y,SLEEP_H,v,0,11)+4} textAnchor="end" fontSize={8} fill="#94a3b8">{v}h</text>
                  ))}

                  {/* Baseline label */}
                  <text x={LW+chartW-4} y={toY(SLEEP_Y,SLEEP_H,7.5,0,11)-3} textAnchor="end" fontSize={7.5} fill="#64748b" opacity={0.7}>BL 7.5h</text>
                </g>

                {/* ── ACTIVITY HEATMAP ── */}
                <g>
                  <line x1={LW} y1={ACTIVITY_Y} x2={LW+chartW} y2={ACTIVITY_Y} stroke="#e2e8f0" strokeWidth={1} />

                  {visibleDays.map(d => {
                    const segH = ACTIVITY_H / 4;
                    const x = toX(d.idx) - cellW/2;
                    return d.act.map((v, si) => (
                      <rect
                        key={`${d.idx}-${si}`}
                        x={x+0.5} y={ACTIVITY_Y + si*segH + 0.5}
                        width={cellW-1} height={segH-1}
                        fill={activityColor(v)}
                        rx={1}
                      />
                    ));
                  })}

                  {/* Time-of-day labels */}
                  {['6a','12p','6p','12a'].map((label, si) => (
                    <text key={si} x={LW-5} y={ACTIVITY_Y + si*(ACTIVITY_H/4) + ACTIVITY_H/8 + 3}
                      textAnchor="end" fontSize={7.5} fill="#94a3b8">{label}</text>
                  ))}
                </g>

                {/* ── PHYSIOLOGY LAYER ── */}
                <g>
                  <line x1={LW} y1={PHYSIO_Y} x2={LW+chartW} y2={PHYSIO_Y} stroke="#e2e8f0" strokeWidth={1} />

                  {/* Baselines */}
                  <line x1={LW} y1={hrBLY} x2={LW+chartW} y2={hrBLY} stroke="#dc2626" strokeWidth={1} strokeDasharray="3 4" opacity={0.35} />
                  <line x1={LW} y1={hrvBLY} x2={LW+chartW} y2={hrvBLY} stroke="#7c3aed" strokeWidth={1} strokeDasharray="3 4" opacity={0.35} />

                  {/* HR area */}
                  {hrPts.length > 1 && (
                    <path d={areaPath(hrPts, PHYSIO_Y, PHYSIO_H)} fill="#dc2626" fillOpacity={0.06} />
                  )}

                  {/* HRV area */}
                  {hrvPts.length > 1 && (
                    <path d={areaPath(hrvPts, PHYSIO_Y, PHYSIO_H)} fill="#7c3aed" fillOpacity={0.06} />
                  )}

                  {/* HR line */}
                  {hrPts.length > 1 && (
                    <path d={smoothPath(hrPts)} fill="none" stroke="#dc2626" strokeWidth={1.75} />
                  )}

                  {/* HRV line */}
                  {hrvPts.length > 1 && (
                    <path d={smoothPath(hrvPts)} fill="none" stroke="#7c3aed" strokeWidth={1.75} />
                  )}

                  {/* Hover dots */}
                  {hovDay !== null && hovDay >= visRange[0] && hovDay <= visRange[1] && (() => {
                    const d = ALL_DAYS[hovDay];
                    return (<>
                      <circle cx={toX(d.idx)} cy={toY(PHYSIO_Y,PHYSIO_H,d.hr,45,130)} r={3.5} fill="#dc2626" stroke="white" strokeWidth={1.5} />
                      <circle cx={toX(d.idx)} cy={toY(PHYSIO_Y,PHYSIO_H,d.hrv,5,80)} r={3.5} fill="#7c3aed" stroke="white" strokeWidth={1.5} />
                    </>);
                  })()}

                  {/* Y ticks */}
                  {[50,70,90,110].map(v => (
                    <text key={v} x={LW-5} y={toY(PHYSIO_Y,PHYSIO_H,v,45,130)+4} textAnchor="end" fontSize={8} fill="#94a3b8">{v}</text>
                  ))}

                  <text x={LW+chartW-4} y={hrBLY-3}  textAnchor="end" fontSize={7.5} fill="#dc2626" opacity={0.7}>BL 70bpm</text>
                  <text x={LW+chartW-4} y={hrvBLY-3} textAnchor="end" fontSize={7.5} fill="#7c3aed" opacity={0.7}>BL 52ms</text>
                </g>

                {/* ── BEHAVIOR LAYER ── */}
                <g>
                  <line x1={LW} y1={BEHAVIOR_Y} x2={LW+chartW} y2={BEHAVIOR_Y} stroke="#e2e8f0" strokeWidth={1} />

                  {/* Baseline */}
                  <line x1={LW} y1={toY(BEHAVIOR_Y,BEHAVIOR_H,50,0,120)} x2={LW+chartW} y2={toY(BEHAVIOR_Y,BEHAVIOR_H,50,0,120)}
                    stroke="#64748b" strokeWidth={1} strokeDasharray="3 4" opacity={0.45} />

                  {/* Bars */}
                  {visibleDays.map(d => {
                    const isHigh = d.beh > 80;
                    const isMed = d.beh > 60;
                    const x = toX(d.idx) - Math.min(cellW*0.35, 10);
                    const barW = Math.min(cellW*0.7, 20);
                    const y = toY(BEHAVIOR_Y,BEHAVIOR_H,d.beh,0,120);
                    const barH = (BEHAVIOR_Y+BEHAVIOR_H) - y;
                    return (
                      <rect key={d.idx} x={x} y={y} width={barW} height={Math.max(1,barH)}
                        fill={isHigh ? '#ef4444' : isMed ? '#f59e0b' : '#94a3b8'}
                        fillOpacity={0.75}
                        rx={1}
                      />
                    );
                  })}

                  {/* Area fill */}
                  {behPts.length > 1 && (
                    <path d={areaPath(behPts, BEHAVIOR_Y, BEHAVIOR_H)} fill="#64748b" fillOpacity={0.06} />
                  )}

                  {/* Y ticks */}
                  {[0,50,100].map(v => (
                    <text key={v} x={LW-5} y={toY(BEHAVIOR_Y,BEHAVIOR_H,v,0,120)+4} textAnchor="end" fontSize={8} fill="#94a3b8">{v}</text>
                  ))}
                </g>

                {/* ── X AXIS ── */}
                <g>
                  <line x1={LW} y1={XAXIS_Y} x2={LW+chartW} y2={XAXIS_Y} stroke="#cbd5e1" strokeWidth={1} />
                  {visibleDays.map((d, vi) => {
                    // Show label every N days to avoid crowding
                    const step = visCount <= 10 ? 1 : visCount <= 20 ? 2 : 3;
                    if (vi % step !== 0) return null;
                    const x = toX(d.idx);
                    return (
                      <g key={d.idx}>
                        <line x1={x} y1={XAXIS_Y} x2={x} y2={XAXIS_Y+4} stroke="#cbd5e1" strokeWidth={1} />
                        <text x={x} y={XAXIS_Y+13} textAnchor="middle" fontSize={9} fill="#64748b" fontWeight={d.dow==='Mon'?600:400}>{d.label}</text>
                        <text x={x} y={XAXIS_Y+23} textAnchor="middle" fontSize={7.5} fill="#94a3b8">{d.dow}</text>
                      </g>
                    );
                  })}
                </g>

                {/* ── ANNOTATIONS ── */}
                {visAnnot.map((ann, ai) => {
                  const startX = Math.max(toX(Math.max(ann.startDay, visRange[0])), LW + 4);
                  const endX   = Math.min(toX(Math.min(ann.endDay, visRange[1])), LW + chartW - 4);
                  if (startX >= endX) return null;
                  const midX = (startX + endX) / 2;
                  const annotY = ann.layerY - 8;
                  const boxW = Math.min(endX - startX, 180);
                  const boxX = Math.max(LW + 4, Math.min(midX - boxW/2, LW + chartW - boxW - 4));
                  const boxH = 18;
                  return (
                    <g key={ai}>
                      {/* Bracket line under annotated range */}
                      <line x1={startX} y1={ann.layerY} x2={endX} y2={ann.layerY} stroke={ann.color} strokeWidth={1.5} opacity={0.6} />
                      <line x1={startX} y1={ann.layerY} x2={startX} y2={ann.layerY+4} stroke={ann.color} strokeWidth={1.5} opacity={0.6} />
                      <line x1={endX} y1={ann.layerY} x2={endX} y2={ann.layerY+4} stroke={ann.color} strokeWidth={1.5} opacity={0.6} />
                      {/* Connector to label */}
                      <line x1={midX} y1={ann.layerY} x2={midX} y2={annotY+boxH} stroke={ann.color} strokeWidth={1} opacity={0.5} strokeDasharray="2 2" />
                      {/* Label box */}
                      <rect x={boxX} y={annotY-boxH+2} width={boxW} height={boxH} rx={3}
                        fill="white" stroke={ann.color} strokeWidth={1} filter="drop-shadow(0 1px 2px rgba(0,0,0,0.08))" />
                      <text x={boxX + boxW/2} y={annotY-boxH+12} textAnchor="middle" fontSize={8.5} fill={ann.color} fontWeight={600}>
                        {ann.text}
                      </text>
                    </g>
                  );
                })}

                {/* ── CROSSHAIR ── */}
                {hovDay !== null && hovDay >= visRange[0] && hovDay <= visRange[1] && (
                  <line
                    x1={toX(hovDay)} y1={RISK_Y}
                    x2={toX(hovDay)} y2={XAXIS_Y}
                    stroke="#1e40af" strokeWidth={1} opacity={0.3}
                    strokeDasharray="3 3"
                    style={{ pointerEvents: 'none' }}
                  />
                )}
              </g>

              {/* ── "Today" marker ── */}
              {29 >= visRange[0] && 29 <= visRange[1] && (
                <g clipPath="url(#chartClip)">
                  <line x1={toX(29)} y1={RISK_Y} x2={toX(29)} y2={XAXIS_Y} stroke="#1e40af" strokeWidth={1.5} strokeDasharray="4 3" opacity={0.6} />
                  <rect x={toX(29)-14} y={RISK_Y-14} width={28} height={14} rx={3} fill="#1e40af" />
                  <text x={toX(29)} y={RISK_Y-4} textAnchor="middle" fontSize={8} fill="white" fontWeight={700}>TODAY</text>
                </g>
              )}
            </svg>

            {/* ── Hover Tooltip ── */}
            {hovData && (() => {
              const svgRect = svgRef.current?.getBoundingClientRect();
              const x = toX(hovData.idx);
              const tipX = x + LW > (chartW + LW) - 200 ? x - 175 : x + 12;
              return (
                <div
                  className="absolute pointer-events-none z-30 bg-white border border-slate-200 rounded shadow-lg"
                  style={{ left: tipX, top: RISK_Y + 4, minWidth: 170 }}
                >
                  <div className="px-3 py-2 border-b border-slate-100 bg-slate-50">
                    <p className="text-slate-800" style={{ fontSize: '11px', fontWeight: 700 }}>{hovData.label} · {hovData.dow}</p>
                    <p className="text-slate-400" style={{ fontSize: '9px' }}>Hover row for values</p>
                  </div>
                  <div className="px-3 py-2 space-y-1.5">
                    <TooltipRow label="Risk Score" value={`${hovData.riskScore.toFixed(0)}/100`} color={hovData.riskScore>=70?'#ef4444':hovData.riskScore>=40?'#f59e0b':'#16a34a'} />
                    <TooltipRow label="Sleep" value={devLabel(hovData.sleep, hovData.sleepBL, 'h')} color={hovData.sleep<5.5?'#f59e0b':'#64748b'} />
                    <TooltipRow label="HR" value={devLabel(hovData.hr, hovData.hrBL, 'bpm')} color="#dc2626" />
                    <TooltipRow label="HRV" value={devLabel(hovData.hrv, hovData.hrvBL, 'ms')} color="#7c3aed" />
                    <TooltipRow label="Behavior" value={devLabel(hovData.beh, hovData.behBL, '')} color={hovData.beh>80?'#ef4444':hovData.beh>60?'#f59e0b':'#64748b'} />
                  </div>
                  {ALERT_EVENTS.filter(a=>a.day===hovData.idx).map(a => (
                    <div key={a.id} className={`px-3 py-1.5 border-t ${a.level==='red'?'bg-red-50 border-red-100':'bg-amber-50 border-amber-100'}`}>
                      <p style={{ fontSize: '10px', color: a.level==='red'?'#dc2626':'#d97706', fontWeight: 600 }}>⚠ {a.msg}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* ── Legend ── */}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-1">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-0.5 bg-blue-800" />
              <span className="text-slate-600" style={{ fontSize: '10px' }}>Risk Score (current)</span>
            </div>
            {showPrev && (
              <div className="flex items-center gap-1.5">
                <svg width={24} height={8}><line x1={0} y1={4} x2={24} y2={4} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 3" /></svg>
                <span className="text-slate-600" style={{ fontSize: '10px' }}>Prior Episode (Oct 2025)</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-3 rounded-sm" style={{ background: '#64748b', opacity: 0.7 }} />
              <span className="text-slate-600" style={{ fontSize: '10px' }}>Sleep (normal)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-3 rounded-sm" style={{ background: '#f59e0b', opacity: 0.7 }} />
              <span className="text-slate-600" style={{ fontSize: '10px' }}>Sleep (abnormal &lt;5.5h)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-0.5" style={{ background: '#dc2626' }} />
              <span className="text-slate-600" style={{ fontSize: '10px' }}>Heart Rate</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-0.5" style={{ background: '#7c3aed' }} />
              <span className="text-slate-600" style={{ fontSize: '10px' }}>HRV</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg width={10} height={10}><polygon points="5,0 10,5 5,10 0,5" fill="#ef4444" /></svg>
              <span className="text-slate-600" style={{ fontSize: '10px' }}>Red Alert</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg width={10} height={10}><polygon points="5,0 10,5 5,10 0,5" fill="#f59e0b" /></svg>
              <span className="text-slate-600" style={{ fontSize: '10px' }}>Yellow Alert</span>
            </div>
            <div className="ml-auto flex items-center gap-3">
              {/* Scroll hint */}
              <span className="text-slate-400" style={{ fontSize: '10px' }}>Scroll to zoom · Drag to pan · Click alert marker for detail</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Alert Detail Panel ── */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setSelectedAlert(null)}>
          <div className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <div className={`px-5 py-4 border-b rounded-t-lg ${selectedAlert.level==='red'?'bg-red-50 border-red-100':'bg-amber-50 border-amber-100'}`}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <AlertTriangle className={`w-4 h-4 ${selectedAlert.level==='red'?'text-red-600':'text-amber-600'}`} />
                  <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: selectedAlert.level==='red'?'#dc2626':'#d97706' }}>
                    {selectedAlert.level==='red'?'Red Alert — Critical':'Yellow Alert — Warning'}
                  </span>
                </div>
                <button onClick={() => setSelectedAlert(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-slate-900" style={{ fontSize: '15px', fontWeight: 700 }}>{selectedAlert.msg}</p>
              <p className="text-slate-500 mt-0.5" style={{ fontSize: '11px' }}>{ALL_DAYS[selectedAlert.day]?.label} · Emma Williams · P-10041</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-slate-700" style={{ fontSize: '13px', lineHeight: 1.6 }}>{selectedAlert.detail}</p>
            </div>
            <div className="px-5 pb-4 flex gap-2">
              <button
                onClick={() => navigate(`/alerts/ALT-0041`)}
                className="flex-1 py-2.5 rounded bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                style={{ fontSize: '13px', fontWeight: 600 }}
              >
                Open Full Alert
              </button>
              <button onClick={() => setSelectedAlert(null)} className="px-4 py-2.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors" style={{ fontSize: '13px' }}>
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function LayerLabels() {
  const labelStyle = { fontSize: 9.5, fontWeight: 600, letterSpacing: 0.5, fill: '#475569', textTransform: 'uppercase' as const };
  const subStyle   = { fontSize: 8.5, fill: '#94a3b8' };
  const iconSize = 10;
  const LX = LW - 8; // right-align labels

  return (
    <g>
      {/* Alert row label */}
      <text x={LX} y={ALERT_Y + ALERT_H/2 + 4} textAnchor="end" {...labelStyle} style={{ fontSize: 8.5, fontWeight: 700, fill: '#64748b' }}>ALERTS</text>

      {/* Risk */}
      <text x={LX} y={RISK_Y + 12} textAnchor="end" {...labelStyle}>Risk</text>
      <text x={LX} y={RISK_Y + 22} textAnchor="end" {...subStyle}>Score</text>

      {/* Sleep */}
      <text x={LX} y={SLEEP_Y + 12} textAnchor="end" {...labelStyle}>Sleep</text>
      <text x={LX} y={SLEEP_Y + 22} textAnchor="end" {...subStyle}>hours/day</text>

      {/* Activity */}
      <text x={LX} y={ACTIVITY_Y + 12} textAnchor="end" {...labelStyle}>Activity</text>
      <text x={LX} y={ACTIVITY_Y + 22} textAnchor="end" {...subStyle}>heatmap</text>

      {/* Physiology */}
      <text x={LX} y={PHYSIO_Y + 12} textAnchor="end" {...labelStyle}>Physio</text>
      <text x={LX} y={PHYSIO_Y + 23} textAnchor="end" style={{ fontSize: 8, fill: '#dc2626' }}>— HR (bpm)</text>
      <text x={LX} y={PHYSIO_Y + 33} textAnchor="end" style={{ fontSize: 8, fill: '#7c3aed' }}>— HRV (ms)</text>

      {/* Behavior */}
      <text x={LX} y={BEHAVIOR_Y + 12} textAnchor="end" {...labelStyle}>Behavior</text>
      <text x={LX} y={BEHAVIOR_Y + 22} textAnchor="end" {...subStyle}>digital signals</text>
    </g>
  );
}

function TooltipRow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500" style={{ fontSize: '10px' }}>{label}</span>
      <span style={{ fontSize: '10.5px', fontWeight: 600, color }}>{value}</span>
    </div>
  );
}
