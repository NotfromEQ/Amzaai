import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Battery,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  MapPin,
  MessageSquare,
  MicOff,
  Moon,
  Phone,
  CalendarClock,
  Shuffle,
  Smartphone,
  TrendingUp,
  Type,
  Zap,
} from 'lucide-react';
import { SentinelAlert } from '../types';

function getPatternIcon(icon: string) {
  const cls = 'w-3 h-3';
  switch (icon) {
    case 'moon': return <Moon className={cls} />;
    case 'heart': return <Heart className={cls} />;
    case 'activity': return <Activity className={cls} />;
    case 'type': return <Type className={cls} />;
    case 'map-pin': return <MapPin className={cls} />;
    case 'mic-off': return <MicOff className={cls} />;
    case 'smartphone': return <Smartphone className={cls} />;
    case 'trending-up': return <TrendingUp className={cls} />;
    case 'zap': return <Zap className={cls} />;
    case 'battery-low': return <Battery className={cls} />;
    case 'message-square-off': return <MessageSquare className={cls} />;
    case 'shuffle': return <Shuffle className={cls} />;
    default: return <AlertTriangle className={cls} />;
  }
}

interface AlertCardProps {
  alert: SentinelAlert;
  isSelected: boolean;
  onClick: () => void;
  onViewDetail: () => void;
}

export function AlertCard({ alert, isSelected, onClick, onViewDetail }: AlertCardProps) {
  const isRed = alert.level === 'red';
  const isEscalated = alert.escalationMinutes > alert.escalationThreshold;

  return (
    <motion.div
      initial={alert.isNew ? { opacity: 0, y: -12 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      onClick={onClick}
      className={`bg-white rounded-lg border cursor-pointer transition-all duration-150 overflow-hidden ${
        isSelected
          ? 'border-blue-400 shadow-md ring-1 ring-blue-200'
          : isRed
          ? 'border-slate-200 hover:border-slate-300 shadow-sm hover:shadow'
          : 'border-slate-200 hover:border-slate-300 shadow-sm hover:shadow'
      }`}
    >
      {/* Severity accent bar */}
      <div className={`h-1 w-full ${isRed ? 'bg-red-500' : 'bg-amber-400'}`} />

      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-2.5">
            {/* Level badge */}
            <div
              className={`flex items-center gap-1 px-2 py-0.5 rounded-sm border shrink-0 ${
                isRed
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              {isRed ? (
                <AlertTriangle className="w-3 h-3" />
              ) : (
                <AlertTriangle className="w-3 h-3" />
              )}
              <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                {isRed ? 'Red Alert' : 'Yellow Alert'}
              </span>
            </div>
            {isEscalated && (
              <motion.div
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="flex items-center gap-1 px-2 py-0.5 rounded-sm bg-orange-50 border border-orange-200 text-orange-700"
              >
                <Clock className="w-3 h-3" />
                <span style={{ fontSize: '10px', fontWeight: 600 }}>Escalated</span>
              </motion.div>
            )}
          </div>
          <div className="flex items-center gap-1 text-slate-400 shrink-0">
            <Clock className="w-3 h-3" />
            <span style={{ fontSize: '11px' }}>{alert.timestamp}</span>
          </div>
        </div>

        {/* Patient info */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>{alert.patientName}</p>
            <p className="text-slate-500" style={{ fontSize: '11px' }}>
              {alert.patientId} · {alert.age}y · {alert.diagnosis}
            </p>
          </div>
          {/* Confidence score */}
          <div className="text-right shrink-0">
            <div
              className={`text-xl tabular-nums ${isRed ? 'text-red-600' : 'text-amber-600'}`}
              style={{ fontWeight: 700, lineHeight: 1 }}
            >
              {alert.confidenceScore}%
            </div>
            <p className="text-slate-400" style={{ fontSize: '10px' }}>
              {alert.confidenceLevel} confidence
            </p>
          </div>
        </div>

        {/* Patterns */}
        <div className="mb-3 space-y-1.5">
          {alert.patterns.map((pattern, i) => (
            <div key={i} className="flex items-start gap-2">
              <div
                className={`mt-0.5 p-1 rounded shrink-0 ${
                  pattern.severity === 'critical'
                    ? isRed ? 'bg-red-50 text-red-500' : 'bg-amber-50 text-amber-600'
                    : 'bg-slate-50 text-slate-400'
                }`}
              >
                {getPatternIcon(pattern.icon)}
              </div>
              <div>
                <span className="text-slate-600" style={{ fontSize: '12px', fontWeight: 500 }}>{pattern.label}: </span>
                <span className="text-slate-800" style={{ fontSize: '12px' }}>{pattern.value}</span>
              </div>
            </div>
          ))}
        </div>

        {/* AI Insight */}
        <div className={`rounded px-3 py-2 mb-3 border-l-2 ${isRed ? 'bg-red-50 border-red-300' : 'bg-amber-50 border-amber-300'}`}>
          <p className="text-slate-500 mb-0.5" style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Insight</p>
          <p className="text-slate-700" style={{ fontSize: '12px' }}>{alert.aiInsight}</p>
        </div>

        {/* Recommended action */}
        <div className="mb-3">
          <p className="text-slate-500 mb-1" style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recommended Action</p>
          <p className="text-slate-700" style={{ fontSize: '12px' }}>{alert.recommendedAction}</p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={e => { e.stopPropagation(); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-white transition-colors ${
              alert.primaryAction === 'Call Now'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
            style={{ fontSize: '12px', fontWeight: 600 }}
          >
            {alert.primaryAction === 'Call Now' ? (
              <Phone className="w-3.5 h-3.5" />
            ) : (
              <CalendarClock className="w-3.5 h-3.5" />
            )}
            {alert.primaryAction}
          </button>
          <button
            onClick={e => { e.stopPropagation(); onViewDetail(); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            style={{ fontSize: '12px', fontWeight: 500 }}
          >
            <Eye className="w-3.5 h-3.5" />
            View Detail
          </button>
          <div className="ml-auto flex items-center gap-1 text-slate-400">
            <span style={{ fontSize: '10px' }}>ID: {alert.id}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
