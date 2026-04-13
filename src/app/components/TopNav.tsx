import { Bell, ChevronDown, Settings, Shield, User, Wifi, BarChart2 } from 'lucide-react';
import { useNavigate } from 'react-router';

interface TopNavProps {
  alertCount: number;
}

export function TopNav({ alertCount }: TopNavProps) {
  const navigate = useNavigate();
  return (
    <header className="bg-slate-900 border-b border-slate-700 px-5 h-14 flex items-center justify-between shrink-0 z-50">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-blue-500 rounded flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-white tracking-tight" style={{ fontSize: '15px', fontWeight: 600 }}>Sentinel AI</span>
            <span className="text-slate-400" style={{ fontSize: '11px' }}>v2.4.1</span>
          </div>
        </div>
        <div className="h-4 w-px bg-slate-700" />
        <span className="text-slate-400" style={{ fontSize: '12px' }}>Alert Management System</span>
        <div className="h-4 w-px bg-slate-700" />
        <div className="flex items-center gap-1.5 text-emerald-400">
          <Wifi className="w-3 h-3" />
          <span style={{ fontSize: '11px' }}>Live · Syncing</span>
        </div>
        <div className="h-4 w-px bg-slate-700" />
        {/* Timeline nav link */}
        <button
          onClick={() => navigate('/timeline')}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
          style={{ fontSize: '11px' }}
        >
          <BarChart2 className="w-3 h-3" />
          Clinical Timeline
        </button>
      </div>

      <div className="flex items-center gap-4">
        {/* Alert indicator */}
        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded px-3 py-1.5">
          <div className="relative">
            <Bell className="w-3.5 h-3.5 text-slate-400" />
            {alertCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-red-500 rounded-full text-white flex items-center justify-center" style={{ fontSize: '8px', fontWeight: 700 }}>
                {alertCount}
              </span>
            )}
          </div>
          <span className="text-slate-300" style={{ fontSize: '12px' }}>{alertCount} Active Alert{alertCount !== 1 ? 's' : ''}</span>
        </div>

        {/* User info */}
        <div className="flex items-center gap-2 cursor-pointer">
          <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-slate-200" style={{ fontSize: '12px', fontWeight: 500 }}>Dr. Rachel Osei</span>
            <span className="text-slate-500" style={{ fontSize: '10px' }}>Attending Psychiatrist</span>
          </div>
          <ChevronDown className="w-3 h-3 text-slate-500" />
        </div>

        <button className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors">
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}