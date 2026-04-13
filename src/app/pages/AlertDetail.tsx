import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Brain,
  CalendarClock,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  Heart,
  Moon,
  Pencil,
  Phone,
  Shield,
  TrendingDown,
  TrendingUp,
  User,
  UserPlus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { mockAlerts } from '../data/alerts';
import { SentinelAlert } from '../types';

const SECTION_ICONS: Record<string, React.ReactNode> = {
  sleep: <Moon className="w-4 h-4" />,
  activity: <Activity className="w-4 h-4" />,
  physiology: <Heart className="w-4 h-4" />,
  behavior: <Brain className="w-4 h-4" />,
};

const SECTION_LABELS: Record<string, string> = {
  sleep: 'Sleep',
  activity: 'Activity',
  physiology: 'Physiology',
  behavior: 'Behavior',
};

function DeviationBar({ deviation }: { deviation: number }) {
  const abs = Math.abs(deviation);
  const clamped = Math.min(abs, 100);
  const isCritical = abs >= 50;
  const isWarning = abs >= 20;
  const color = isCritical ? 'bg-red-500' : isWarning ? 'bg-amber-400' : 'bg-slate-400';

  return (
    <div className="flex items-center gap-2 flex-1">
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
        />
      </div>
      <span
        className={`tabular-nums shrink-0 ${isCritical ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-slate-500'}`}
        style={{ fontSize: '11px', fontWeight: 600, minWidth: '44px', textAlign: 'right' }}
      >
        {deviation > 0 ? '+' : ''}{deviation}%
      </span>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded shadow-lg p-2.5">
        <p className="text-slate-600 mb-1.5" style={{ fontSize: '11px', fontWeight: 600 }}>{label}</p>
        {payload.map((entry: any, i: number) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            <p style={{ fontSize: '11px', color: '#475569' }}>
              {entry.name}: <span style={{ fontWeight: 600, color: entry.color }}>{entry.value}</span>
            </p>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

function EscalationTimer({ alert }: { alert: SentinelAlert }) {
  const isEscalated = alert.escalationMinutes > alert.escalationThreshold;
  const remaining = alert.escalationThreshold - alert.escalationMinutes;
  const progress = Math.min((alert.escalationMinutes / alert.escalationThreshold) * 100, 100);

  return (
    <div className={`rounded-lg border p-4 ${isEscalated ? 'bg-orange-50 border-orange-200' : 'bg-white border-slate-200'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Clock className={`w-4 h-4 ${isEscalated ? 'text-orange-600' : 'text-slate-500'}`} />
          <span className={`${isEscalated ? 'text-orange-700' : 'text-slate-700'}`} style={{ fontSize: '13px', fontWeight: 600 }}>
            Escalation Timer
          </span>
        </div>
        {isEscalated ? (
          <motion.span
            className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded"
            animate={{ opacity: [1, 0.6, 1] }}
            transition={{ duration: 1.4, repeat: Infinity }}
            style={{ fontSize: '11px', fontWeight: 700 }}
          >
            ESCALATED
          </motion.span>
        ) : (
          <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded" style={{ fontSize: '11px' }}>
            {remaining} min remaining
          </span>
        )}
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-2">
        <motion.div
          className={`h-full rounded-full ${isEscalated ? 'bg-orange-500' : 'bg-blue-500'}`}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <p className={`${isEscalated ? 'text-orange-600' : 'text-slate-500'}`} style={{ fontSize: '12px' }}>
        {isEscalated
          ? `No action taken in ${alert.escalationMinutes} minutes → automatically escalated to on-call team`
          : `Alert will auto-escalate if no action taken within ${remaining} minutes`}
      </p>
    </div>
  );
}

export function AlertDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'timeline' | 'history'>('overview');

  const alert = mockAlerts.find(a => a.id === id);

  if (!alert) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <p className="text-slate-500" style={{ fontSize: '14px' }}>Alert not found</p>
          <button onClick={() => navigate('/')} className="mt-3 text-blue-600 hover:underline" style={{ fontSize: '13px' }}>
            Back to Alert Center
          </button>
        </div>
      </div>
    );
  }

  const isRed = alert.level === 'red';
  const sections = ['sleep', 'activity', 'physiology', 'behavior'] as const;

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      {/* Top bar */}
      <header className="bg-slate-900 border-b border-slate-700 px-5 h-14 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
            style={{ fontSize: '13px' }}
          >
            <ArrowLeft className="w-4 h-4" />
            Alert Center
          </button>
          <div className="h-4 w-px bg-slate-700" />
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-400" />
            <span className="text-white" style={{ fontSize: '14px', fontWeight: 600 }}>Alert Deep Dive</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-400" style={{ fontSize: '11px' }}>{alert.id}</span>
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded border ${
              isRed ? 'bg-red-900/40 border-red-700 text-red-300' : 'bg-amber-900/40 border-amber-700 text-amber-300'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            <span style={{ fontSize: '11px', fontWeight: 700 }}>
              {isRed ? 'RED ALERT' : 'YELLOW ALERT'}
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main content */}
        <div className="flex-1 overflow-y-auto">
          {/* Patient header */}
          <div className={`px-8 py-6 border-b border-slate-200 ${isRed ? 'bg-red-50' : 'bg-amber-50'}`}>
            <div className="max-w-5xl mx-auto">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded border ${
                        isRed ? 'bg-white border-red-200 text-red-700' : 'bg-white border-amber-200 text-amber-700'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                        {isRed ? 'Red Alert — Critical Risk' : 'Yellow Alert — Early Warning'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-500">
                      <Clock className="w-3.5 h-3.5" />
                      <span style={{ fontSize: '12px' }}>{alert.timestamp}</span>
                    </div>
                  </div>
                  <h1 className="text-slate-900 mb-1" style={{ fontSize: '24px', fontWeight: 700 }}>{alert.patientName}</h1>
                  <p className="text-slate-600" style={{ fontSize: '13px' }}>
                    {alert.patientId} · {alert.age} years old · {alert.diagnosis}
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-slate-500" style={{ fontSize: '12px' }}>
                      Attending: <span style={{ fontWeight: 600, color: '#1e293b' }}>{alert.attendingPhysician}</span>
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500" style={{ fontSize: '12px' }}>
                      Case Manager: <span style={{ fontWeight: 600, color: '#1e293b' }}>{alert.caseManager}</span>
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`${isRed ? 'text-red-600' : 'text-amber-600'}`} style={{ fontSize: '48px', fontWeight: 800, lineHeight: 1 }}>
                    {alert.confidenceScore}%
                  </div>
                  <p className="text-slate-500" style={{ fontSize: '12px' }}>{alert.confidenceLevel} confidence</p>
                  {alert.patternSimilarity && (
                    <p className="text-slate-500 mt-1" style={{ fontSize: '11px' }}>
                      <span className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded" style={{ fontWeight: 600 }}>
                        {alert.patternSimilarity}% match
                      </span>
                      {' '}to prior episode
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white border-b border-slate-200 px-8">
            <div className="max-w-5xl mx-auto flex gap-0">
              {(['overview', 'timeline', 'history'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-3 border-b-2 transition-colors capitalize ${
                    activeTab === tab
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                  style={{ fontSize: '13px', fontWeight: activeTab === tab ? 600 : 400 }}
                >
                  {tab === 'overview' ? 'Clinical Overview' : tab === 'timeline' ? '7-Day Timeline' : 'Episode History'}
                </button>
              ))}
            </div>
          </div>

          <div className="px-8 py-6 max-w-5xl mx-auto space-y-6">
            {activeTab === 'overview' && (
              <>
                {/* AI Clinical Summary */}
                <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Brain className="w-4 h-4 text-blue-600" />
                    <h2 className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>AI Clinical Summary</h2>
                  </div>
                  <div className={`rounded border-l-4 px-4 py-3 mb-3 ${isRed ? 'bg-red-50 border-red-400' : 'bg-amber-50 border-amber-400'}`}>
                    <p className="text-slate-800" style={{ fontSize: '14px', lineHeight: 1.7 }}>{alert.aiSummary}</p>
                  </div>
                  {alert.patternSimilarity && alert.lastEpisodeDate && (
                    <div className="flex items-center gap-3 pt-2">
                      <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded">
                        <ChevronRight className="w-3.5 h-3.5 text-blue-500" />
                        <div>
                          <p className="text-blue-700" style={{ fontSize: '12px', fontWeight: 600 }}>
                            Pattern Similarity: {alert.patternSimilarity}%
                          </p>
                          <p className="text-blue-500" style={{ fontSize: '11px' }}>
                            Closest match to episode on {alert.lastEpisodeDate}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Escalation Timer */}
                <EscalationTimer alert={alert} />

                {/* Trigger Breakdown */}
                <section className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-slate-600" />
                    <h2 className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>Trigger Breakdown</h2>
                    <span className="text-slate-400 ml-auto" style={{ fontSize: '11px' }}>Current vs. Personal Baseline</span>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
                    {sections.map(section => {
                      const metrics = alert.triggerBreakdown[section];
                      return (
                        <div key={section} className="p-5">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-slate-500">{SECTION_ICONS[section]}</span>
                            <h3 className="text-slate-800" style={{ fontSize: '13px', fontWeight: 600 }}>{SECTION_LABELS[section]}</h3>
                          </div>
                          <div className="space-y-3">
                            {metrics.map((metric, i) => (
                              <div key={i}>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-slate-600" style={{ fontSize: '12px' }}>{metric.label}</span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-slate-400" style={{ fontSize: '10px' }}>
                                      Base: {metric.baseline}{metric.unit}
                                    </span>
                                    <span className="text-slate-800" style={{ fontSize: '12px', fontWeight: 600 }}>
                                      {metric.current}{metric.unit}
                                    </span>
                                    {metric.direction === 'up' ? (
                                      <TrendingUp className={`w-3 h-3 ${Math.abs(metric.deviation) >= 50 ? 'text-red-500' : 'text-amber-500'}`} />
                                    ) : (
                                      <TrendingDown className={`w-3 h-3 ${Math.abs(metric.deviation) >= 50 ? 'text-red-500' : 'text-amber-500'}`} />
                                    )}
                                  </div>
                                </div>
                                <DeviationBar deviation={metric.deviation} />
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Recommended Clinical Actions */}
                <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckSquare className="w-4 h-4 text-slate-600" />
                    <h2 className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>Recommended Clinical Actions</h2>
                  </div>
                  <div className="bg-slate-50 rounded border border-slate-100 px-4 py-3 mb-3">
                    <p className="text-slate-700" style={{ fontSize: '13px', lineHeight: 1.7 }}>{alert.recommendedAction}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Review medication compliance', checked: false },
                      { label: 'Contact emergency contact if unreachable', checked: false },
                      { label: 'Document clinical assessment', checked: false },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-2 p-2.5 bg-slate-50 rounded border border-slate-100">
                        <div className="w-3.5 h-3.5 rounded border border-slate-300 bg-white mt-0.5 shrink-0" />
                        <span className="text-slate-600" style={{ fontSize: '11px' }}>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {activeTab === 'timeline' && (
              <div className="space-y-5">
                {/* Risk Score Chart */}
                <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>Risk Score Trajectory</h2>
                      <p className="text-slate-400" style={{ fontSize: '11px' }}>7-day composite risk score (0–100)</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-red-400 inline-block rounded" /><span className="text-slate-400" style={{ fontSize: '10px' }}>Critical ≥70</span></div>
                      <div className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-amber-400 inline-block rounded" /><span className="text-slate-400" style={{ fontSize: '10px' }}>Warning ≥40</span></div>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={alert.timeline} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
                      <CartesianGrid strokeDasharray="2 4" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <ReferenceLine key="ref-critical" y={70} stroke="#ef4444" strokeDasharray="3 3" strokeWidth={1.5} opacity={0.6} label={{ value: 'Critical', position: 'right', fontSize: 9, fill: '#ef4444' }} />
                      <ReferenceLine key="ref-warning" y={40} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth={1.5} opacity={0.6} label={{ value: 'Warning', position: 'right', fontSize: 9, fill: '#f59e0b' }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="riskScore"
                        name="Risk Score"
                        stroke={isRed ? '#ef4444' : '#f59e0b'}
                        strokeWidth={2.5}
                        fill={isRed ? '#ef4444' : '#f59e0b'}
                        fillOpacity={0.12}
                        dot={{ r: 3, fill: isRed ? '#ef4444' : '#f59e0b', strokeWidth: 0 }}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </section>

                {/* Multi-signal chart */}
                <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>Signal Overview</h2>
                    <p className="text-slate-400" style={{ fontSize: '11px' }}>Sleep (hours), HRV (ms), Activity index (0–100)</p>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={alert.timeline} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
                      <CartesianGrid strokeDasharray="2 4" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend
                        iconType="line"
                        wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                      />
                      <Line type="monotone" dataKey="sleepHours" name="Sleep (h)" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: '#3b82f6' }} activeDot={{ r: 4 }} />
                      <Line type="monotone" dataKey="hrv" name="HRV (ms)" stroke="#10b981" strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: '#10b981' }} activeDot={{ r: 4 }} />
                      <Line type="monotone" dataKey="activityIndex" name="Activity Index" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: '#8b5cf6' }} activeDot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </section>

                {/* Daily data table */}
                <section className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-100">
                    <h2 className="text-slate-900" style={{ fontSize: '13px', fontWeight: 600 }}>Daily Data Summary</h2>
                  </div>
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        {['Date', 'Risk Score', 'Sleep (h)', 'HRV (ms)', 'Activity Index'].map(h => (
                          <th key={h} className="px-5 py-2.5 text-left text-slate-500" style={{ fontSize: '11px', fontWeight: 600 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {alert.timeline.map((row, i) => {
                        const isLast = i === alert.timeline.length - 1;
                        const riskColor = row.riskScore >= 70 ? 'text-red-600' : row.riskScore >= 40 ? 'text-amber-600' : 'text-emerald-600';
                        return (
                          <tr key={i} className={`border-b border-slate-50 ${isLast ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}>
                            <td className="px-5 py-2.5">
                              <span className="text-slate-800" style={{ fontSize: '12px', fontWeight: isLast ? 600 : 400 }}>
                                {row.day}
                                {isLast && <span className="ml-2 px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded" style={{ fontSize: '9px', fontWeight: 600 }}>TODAY</span>}
                              </span>
                              <br />
                              <span className="text-slate-400" style={{ fontSize: '10px' }}>{row.date}</span>
                            </td>
                            <td className="px-5 py-2.5">
                              <span className={`tabular-nums ${riskColor}`} style={{ fontSize: '13px', fontWeight: 600 }}>{row.riskScore}</span>
                            </td>
                            <td className="px-5 py-2.5 text-slate-700 tabular-nums" style={{ fontSize: '12px' }}>{row.sleepHours}h</td>
                            <td className="px-5 py-2.5 text-slate-700 tabular-nums" style={{ fontSize: '12px' }}>{row.hrv} ms</td>
                            <td className="px-5 py-2.5 text-slate-700 tabular-nums" style={{ fontSize: '12px' }}>{row.activityIndex}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </section>
              </div>
            )}

            {activeTab === 'history' && (
              <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 text-slate-600" />
                  <h2 className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>Episode History</h2>
                </div>
                {alert.lastEpisodeDate ? (
                  <div className="relative pl-5">
                    <div className="absolute left-0 top-0 bottom-0 w-px bg-slate-200" />
                    {[
                      {
                        date: 'Today · ' + alert.timestamp,
                        type: alert.level === 'red' ? 'Red Alert' : 'Yellow Alert',
                        description: `Sentinel AI detected ${alert.level === 'red' ? 'critical' : 'early warning'} risk signal. Confidence: ${alert.confidenceScore}%.`,
                        color: alert.level === 'red' ? 'bg-red-500' : 'bg-amber-400',
                        current: true,
                      },
                      {
                        date: alert.lastEpisodeDate,
                        type: 'Prior Episode',
                        description: `Pattern similarity to current alert: ${alert.patternSimilarity}%. Clinical intervention recorded.`,
                        color: 'bg-orange-400',
                        current: false,
                      },
                      {
                        date: '6 months prior',
                        type: 'Stable Period',
                        description: 'Patient in remission. Monitoring maintained at standard frequency.',
                        color: 'bg-emerald-500',
                        current: false,
                      },
                    ].map((event, i) => (
                      <div key={i} className="relative pl-5 pb-5 last:pb-0">
                        <div className={`absolute left-0 top-1 w-3 h-3 rounded-full border-2 border-white -ml-1.5 ${event.color}`} />
                        <div className={`rounded-lg border p-3.5 ${event.current ? 'border-blue-200 bg-blue-50/50' : 'border-slate-100 bg-slate-50'}`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-slate-700" style={{ fontSize: '12px', fontWeight: 600 }}>{event.type}</span>
                            <span className="text-slate-400" style={{ fontSize: '11px' }}>{event.date}</span>
                          </div>
                          <p className="text-slate-600" style={{ fontSize: '12px' }}>{event.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    <p style={{ fontSize: '13px' }}>No prior episode history available</p>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Right action sidebar */}
        <aside className="w-[280px] shrink-0 border-l border-slate-200 bg-white flex flex-col overflow-hidden">
          <div className="px-4 py-4 border-b border-slate-100">
            <h3 className="text-slate-700" style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Clinical Actions
            </h3>
          </div>

          <div className="flex-1 px-4 py-4 space-y-3 overflow-y-auto">
            <button className="w-full flex items-center gap-3 py-3 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors">
              <div className="w-8 h-8 rounded-full bg-red-500/40 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p style={{ fontSize: '13px', fontWeight: 600 }}>Call Patient</p>
                <p style={{ fontSize: '10px', opacity: 0.8 }}>Direct line · Logged automatically</p>
              </div>
            </button>

            <button className="w-full flex items-center gap-3 py-3 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                <CalendarClock className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-left">
                <p style={{ fontSize: '13px', fontWeight: 600 }}>Schedule Appointment</p>
                <p className="text-slate-400" style={{ fontSize: '10px' }}>Urgent or routine slot</p>
              </div>
            </button>

            <button className="w-full flex items-center gap-3 py-3 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-left">
                <p style={{ fontSize: '13px', fontWeight: 600 }}>Assign Nurse</p>
                <p className="text-slate-400" style={{ fontSize: '10px' }}>Welfare check or follow-up</p>
              </div>
            </button>

            <div className="pt-1">
              <button
                onClick={() => setNoteOpen(!noteOpen)}
                className="w-full flex items-center gap-3 py-3 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                  <Pencil className="w-4 h-4 text-slate-600" />
                </div>
                <div className="text-left">
                  <p style={{ fontSize: '13px', fontWeight: 600 }}>Add Clinical Note</p>
                  <p className="text-slate-400" style={{ fontSize: '10px' }}>Logged to patient record</p>
                </div>
              </button>

              {noteOpen && (
                <div className="mt-2 space-y-2">
                  <textarea
                    value={noteText}
                    onChange={e => setNoteText(e.target.value)}
                    placeholder="Enter clinical note..."
                    className="w-full border border-slate-300 rounded p-2.5 text-slate-700 resize-none focus:outline-none focus:border-blue-400"
                    style={{ fontSize: '12px' }}
                    rows={4}
                  />
                  <div className="flex gap-2">
                    <button
                      className="flex-1 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                      style={{ fontSize: '12px', fontWeight: 600 }}
                    >
                      Save Note
                    </button>
                    <button
                      onClick={() => setNoteOpen(false)}
                      className="px-3 py-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 transition-colors"
                      style={{ fontSize: '12px' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Alert status */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-slate-500 mb-2" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Alert Status
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600" style={{ fontSize: '12px' }}>Alert ID</span>
                  <span className="text-slate-800 font-mono" style={{ fontSize: '11px' }}>{alert.id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600" style={{ fontSize: '12px' }}>Open for</span>
                  <span className={`tabular-nums ${alert.escalationMinutes > alert.escalationThreshold ? 'text-orange-600' : 'text-slate-700'}`} style={{ fontSize: '12px', fontWeight: 600 }}>
                    {alert.escalationMinutes} min
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600" style={{ fontSize: '12px' }}>Escalated</span>
                  <span className={`px-2 py-0.5 rounded ${alert.escalated ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'}`} style={{ fontSize: '11px', fontWeight: 600 }}>
                    {alert.escalated ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick resolve */}
            <div className="pt-3 border-t border-slate-100">
              <button className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-emerald-300 text-emerald-700 hover:bg-emerald-50 transition-colors">
                <CheckSquare className="w-4 h-4" />
                <span style={{ fontSize: '13px', fontWeight: 600 }}>Mark as Reviewed</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}