import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Brain,
  CalendarClock,
  CheckSquare,
  Clock,
  ExternalLink,
  Heart,
  Moon,
  Pencil,
  Phone,
  TrendingDown,
  TrendingUp,
  User,
  UserPlus,
} from 'lucide-react';
import { SentinelAlert } from '../types';

interface QuickDetailViewProps {
  alert: SentinelAlert;
  onViewFullDetail: () => void;
}

const SECTION_ICONS: Record<string, React.ReactNode> = {
  sleep: <Moon className="w-3.5 h-3.5" />,
  activity: <Activity className="w-3.5 h-3.5" />,
  physiology: <Heart className="w-3.5 h-3.5" />,
  behavior: <Brain className="w-3.5 h-3.5" />,
};

const SECTION_LABELS: Record<string, string> = {
  sleep: 'Sleep',
  activity: 'Activity',
  physiology: 'Physiology',
  behavior: 'Behavior',
};

function MetricRow({ metric }: { metric: { label: string; current: number; baseline: number; unit: string; deviation: number; direction: 'up' | 'down' } }) {
  const isCritical = Math.abs(metric.deviation) >= 50;
  const isWarning = Math.abs(metric.deviation) >= 20;
  const color = isCritical ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-slate-600';

  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
      <p className="text-slate-600" style={{ fontSize: '11px' }}>{metric.label}</p>
      <div className="flex items-center gap-3">
        <span className="text-slate-400" style={{ fontSize: '10px' }}>
          Base: {metric.baseline}{metric.unit}
        </span>
        <div className="flex items-center gap-1">
          {metric.direction === 'up' ? (
            <TrendingUp className={`w-3 h-3 ${color}`} />
          ) : (
            <TrendingDown className={`w-3 h-3 ${color}`} />
          )}
          <span className={`tabular-nums ${color}`} style={{ fontSize: '12px', fontWeight: 600 }}>
            {metric.current}{metric.unit}
          </span>
          <span className={`${color}`} style={{ fontSize: '10px' }}>
            ({metric.deviation > 0 ? '+' : ''}{metric.deviation}%)
          </span>
        </div>
      </div>
    </div>
  );
}

/** Pure SVG sparkline — no recharts, no key conflicts */
function RiskSparkline({
  data,
  color,
}: {
  data: Array<{ day: string; riskScore: number }>;
  color: string;
}) {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; day: string; score: number } | null>(null);

  const W = 300;
  const H = 90;
  const padL = 0;
  const padR = 4;
  const padT = 4;
  const padB = 18; // room for labels

  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const n = data.length;
  const xStep = chartW / Math.max(n - 1, 1);

  const toX = (i: number) => padL + i * xStep;
  const toY = (v: number) => padT + chartH - (v / 100) * chartH;

  // reference line Y coords
  const yRef70 = toY(70);
  const yRef40 = toY(40);

  // polyline points
  const pts = data.map((d, i) => `${toX(i)},${toY(d.riskScore)}`).join(' ');

  // filled area polygon
  const areaPts = [
    `${toX(0)},${toY(0)}`,
    ...data.map((d, i) => `${toX(i)},${toY(d.riskScore)}`),
    `${toX(n - 1)},${toY(0)}`,
  ].join(' ');

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={H}
        style={{ display: 'block', overflow: 'visible' }}
        onMouseLeave={() => setTooltip(null)}
      >
        {/* Horizontal grid lines */}
        {[20, 40, 60, 80, 100].map(v => (
          <line
            key={v}
            x1={padL}
            y1={toY(v)}
            x2={W - padR}
            y2={toY(v)}
            stroke="#e2e8f0"
            strokeWidth={1}
            strokeDasharray="2 4"
          />
        ))}

        {/* Reference lines */}
        <line x1={padL} y1={yRef70} x2={W - padR} y2={yRef70} stroke="#ef4444" strokeWidth={1} strokeDasharray="3 3" opacity={0.55} />
        <line x1={padL} y1={yRef40} x2={W - padR} y2={yRef40} stroke="#f59e0b" strokeWidth={1} strokeDasharray="3 3" opacity={0.55} />

        {/* Filled area */}
        <polygon points={areaPts} fill={color} fillOpacity={0.10} />

        {/* Line */}
        <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* X-axis labels */}
        {data.map((d, i) => (
          <text
            key={i}
            x={toX(i)}
            y={H - 4}
            textAnchor="middle"
            fontSize={8}
            fill="#94a3b8"
          >
            {d.day}
          </text>
        ))}

        {/* Hover hit areas + dots */}
        {data.map((d, i) => (
          <g key={i}>
            <rect
              x={toX(i) - xStep / 2}
              y={padT}
              width={xStep}
              height={chartH}
              fill="transparent"
              style={{ cursor: 'crosshair' }}
              onMouseEnter={() =>
                setTooltip({ x: toX(i), y: toY(d.riskScore), day: d.day, score: d.riskScore })
              }
            />
            {tooltip?.day === d.day && (
              <circle cx={toX(i)} cy={toY(d.riskScore)} r={4} fill={color} stroke="white" strokeWidth={1.5} />
            )}
          </g>
        ))}

        {/* Tooltip */}
        {tooltip && (
          <g>
            <rect
              x={Math.min(tooltip.x - 30, W - 66)}
              y={tooltip.y - 30}
              width={60}
              height={22}
              rx={3}
              fill="white"
              stroke="#e2e8f0"
              strokeWidth={1}
              filter="drop-shadow(0 1px 2px rgba(0,0,0,0.08))"
            />
            <text
              x={Math.min(tooltip.x - 30, W - 66) + 30}
              y={tooltip.y - 22}
              textAnchor="middle"
              fontSize={9}
              fill="#64748b"
              fontWeight={600}
            >
              {tooltip.day}
            </text>
            <text
              x={Math.min(tooltip.x - 30, W - 66) + 30}
              y={tooltip.y - 12}
              textAnchor="middle"
              fontSize={9}
              fill={color}
              fontWeight={700}
            >
              Score: {tooltip.score}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function QuickDetailView({ alert, onViewFullDetail }: QuickDetailViewProps) {
  const isRed = alert.level === 'red';
  const isEscalated = alert.escalationMinutes > alert.escalationThreshold;
  const chartColor = isRed ? '#ef4444' : '#f59e0b';

  const sections = ['sleep', 'activity', 'physiology', 'behavior'] as const;

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-white">
      {/* Header */}
      <div className={`px-4 py-4 border-b border-slate-100 ${isRed ? 'bg-red-50' : 'bg-amber-50'}`}>
        <div className="flex items-start justify-between mb-2">
          <div
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-sm border ${
              isRed ? 'bg-white border-red-200 text-red-700' : 'bg-white border-amber-200 text-amber-700'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              {isRed ? 'Red Alert — Critical' : 'Yellow Alert — Warning'}
            </span>
          </div>
          <button
            onClick={onViewFullDetail}
            className="flex items-center gap-1 text-blue-600 hover:text-blue-800 transition-colors"
            style={{ fontSize: '11px' }}
          >
            <ExternalLink className="w-3 h-3" />
            Full Detail
          </button>
        </div>
        <h2 className="text-slate-900 mb-0.5" style={{ fontSize: '16px', fontWeight: 700 }}>{alert.patientName}</h2>
        <p className="text-slate-500" style={{ fontSize: '11px' }}>
          {alert.patientId} · {alert.age}y · {alert.diagnosis}
        </p>
        <div className="flex items-center gap-3 mt-2">
          <div>
            <span className={`${isRed ? 'text-red-600' : 'text-amber-600'}`} style={{ fontSize: '20px', fontWeight: 700 }}>
              {alert.confidenceScore}%
            </span>
            <span className="text-slate-500 ml-1" style={{ fontSize: '11px' }}>confidence</span>
          </div>
          <div className="h-4 w-px bg-slate-200" />
          <div className="flex items-center gap-1 text-slate-500">
            <Clock className="w-3 h-3" />
            <span style={{ fontSize: '11px' }}>{alert.timestamp}</span>
          </div>
        </div>
      </div>

      {/* Escalation warning */}
      {isEscalated && (
        <div className="mx-4 mt-3 px-3 py-2 bg-orange-50 border border-orange-200 rounded flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
          <p className="text-orange-700" style={{ fontSize: '11px' }}>
            <span style={{ fontWeight: 600 }}>No action taken</span> — Alert open for{' '}
            {alert.escalationMinutes} minutes. Auto-escalated to care team.
          </p>
        </div>
      )}

      <div className="px-4 py-4 space-y-5">
        {/* AI Summary */}
        <section>
          <div className="flex items-center gap-1.5 mb-2">
            <Brain className="w-3.5 h-3.5 text-blue-600" />
            <p className="text-slate-700" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              AI Clinical Summary
            </p>
          </div>
          <div className="bg-slate-50 rounded border border-slate-100 px-3 py-2.5">
            <p className="text-slate-700" style={{ fontSize: '12px', lineHeight: 1.6 }}>{alert.aiSummary}</p>
            {alert.patternSimilarity && alert.lastEpisodeDate && (
              <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-2">
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded" style={{ fontSize: '10px', fontWeight: 600 }}>
                  {alert.patternSimilarity}% similar
                </span>
                <span className="text-slate-500" style={{ fontSize: '11px' }}>
                  to episode on {alert.lastEpisodeDate}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Trigger Breakdown */}
        <section>
          <p className="text-slate-700 mb-2" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Trigger Breakdown
          </p>
          <div className="space-y-3">
            {sections.map(section => {
              const metrics = alert.triggerBreakdown[section];
              if (!metrics || metrics.length === 0) return null;
              return (
                <div key={section} className="border border-slate-100 rounded overflow-hidden">
                  <div className="bg-slate-50 px-3 py-1.5 flex items-center gap-1.5 border-b border-slate-100">
                    <span className="text-slate-500">{SECTION_ICONS[section]}</span>
                    <span className="text-slate-700" style={{ fontSize: '11px', fontWeight: 600 }}>
                      {SECTION_LABELS[section]}
                    </span>
                  </div>
                  <div className="px-3 py-1">
                    {metrics.map((m, i) => (
                      <MetricRow key={i} metric={m} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7-day Timeline */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <p className="text-slate-700" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              7-Day Risk Timeline
            </p>
            <span className="text-slate-400" style={{ fontSize: '10px' }}>Risk score (0–100)</span>
          </div>
          <div className="bg-slate-50 rounded border border-slate-100 p-3">
            <RiskSparkline data={alert.timeline} color={chartColor} />
            <div className="flex items-center gap-4 mt-1 justify-end">
              <div className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-500 inline-block" /><span className="text-slate-400" style={{ fontSize: '9px' }}>Critical (70+)</span></div>
              <div className="flex items-center gap-1"><span className="w-3 h-0.5 bg-amber-400 inline-block" /><span className="text-slate-400" style={{ fontSize: '9px' }}>Warning (40+)</span></div>
            </div>
          </div>
        </section>

        {/* Recommended Actions */}
        <section>
          <p className="text-slate-700 mb-2" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Recommended Actions
          </p>
          <div className="bg-slate-50 rounded border border-slate-100 px-3 py-2.5">
            <p className="text-slate-700" style={{ fontSize: '12px', lineHeight: 1.6 }}>{alert.recommendedAction}</p>
          </div>
        </section>

        {/* Care Team */}
        <section>
          <p className="text-slate-700 mb-2" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Assigned Care Team
          </p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <User className="w-3 h-3 text-slate-400" />
              <span className="text-slate-600" style={{ fontSize: '11px' }}>Attending: <span style={{ fontWeight: 600 }}>{alert.attendingPhysician}</span></span>
            </div>
            <div className="flex items-center gap-2">
              <UserPlus className="w-3 h-3 text-slate-400" />
              <span className="text-slate-600" style={{ fontSize: '11px' }}>Case Manager: <span style={{ fontWeight: 600 }}>{alert.caseManager}</span></span>
            </div>
          </div>
        </section>
      </div>

      {/* Action buttons */}
      <div className="sticky bottom-0 bg-white border-t border-slate-200 px-4 py-3 flex flex-col gap-2">
        <button
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-red-600 hover:bg-red-700 text-white transition-colors"
          style={{ fontSize: '13px', fontWeight: 600 }}
        >
          <Phone className="w-4 h-4" />
          Call Patient
        </button>
        <div className="flex gap-2">
          <button
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            style={{ fontSize: '12px', fontWeight: 500 }}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Assign Nurse
          </button>
          <button
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            style={{ fontSize: '12px', fontWeight: 500 }}
          >
            <Pencil className="w-3.5 h-3.5" />
            Add Note
          </button>
        </div>
      </div>
    </div>
  );
}