import { AlertTriangle, Bell, CheckCircle, ChevronRight, Clock, Users } from 'lucide-react';
import { SentinelAlert } from '../types';

type FilterTab = 'all' | 'red' | 'yellow';

interface LeftPanelProps {
  alerts: SentinelAlert[];
  activeTab: FilterTab;
  onTabChange: (tab: FilterTab) => void;
  selectedAlertId: string | null;
  onAlertSelect: (id: string) => void;
}

export function LeftPanel({ alerts, activeTab, onTabChange, selectedAlertId, onAlertSelect }: LeftPanelProps) {
  const redCount = alerts.filter(a => a.level === 'red').length;
  const yellowCount = alerts.filter(a => a.level === 'yellow').length;

  const tabs: { key: FilterTab; label: string; count: number; color: string }[] = [
    { key: 'all', label: 'All Alerts', count: alerts.length, color: 'text-slate-700' },
    { key: 'red', label: 'Red Alerts', count: redCount, color: 'text-red-600' },
    { key: 'yellow', label: 'Yellow Alerts', count: yellowCount, color: 'text-amber-600' },
  ];

  const filteredAlerts =
    activeTab === 'all' ? alerts : alerts.filter(a => a.level === activeTab);

  return (
    <aside className="w-[220px] shrink-0 bg-white border-r border-slate-200 flex flex-col">
      {/* Header */}
      <div className="px-4 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2 mb-1">
          <Bell className="w-3.5 h-3.5 text-slate-500" />
          <span className="text-slate-800" style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Alert Center</span>
        </div>
        <p className="text-slate-400" style={{ fontSize: '11px' }}>Triage Mode · April 13, 2026</p>
      </div>

      {/* Tabs */}
      <nav className="px-3 py-3 border-b border-slate-100 space-y-0.5">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-left transition-colors ${
              activeTab === tab.key
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2">
              {tab.key === 'red' && <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />}
              {tab.key === 'yellow' && <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
              {tab.key === 'all' && <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />}
              <span style={{ fontSize: '13px', fontWeight: activeTab === tab.key ? 600 : 400 }}>{tab.label}</span>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-white ${
                tab.key === 'red' ? 'bg-red-500' : tab.key === 'yellow' ? 'bg-amber-400' : 'bg-slate-400'
              }`}
              style={{ fontSize: '10px', fontWeight: 700, minWidth: '18px', textAlign: 'center' }}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </nav>

      {/* Quick patient list */}
      <div className="px-3 py-3 flex-1 overflow-y-auto">
        <p className="text-slate-400 mb-2 px-2.5" style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Patients</p>
        <div className="space-y-0.5">
          {filteredAlerts.map(alert => (
            <button
              key={alert.id}
              onClick={() => onAlertSelect(alert.id)}
              className={`w-full flex items-center gap-2 px-2.5 py-2 rounded text-left transition-colors ${
                selectedAlertId === alert.id
                  ? 'bg-blue-50 border border-blue-200'
                  : 'hover:bg-slate-50 border border-transparent'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  alert.level === 'red' ? 'bg-red-500' : 'bg-amber-400'
                }`}
              />
              <div className="flex-1 min-w-0">
                <p
                  className="text-slate-800 truncate"
                  style={{ fontSize: '12px', fontWeight: selectedAlertId === alert.id ? 600 : 400 }}
                >
                  {alert.patientName}
                </p>
                <p className="text-slate-400 truncate" style={{ fontSize: '10px' }}>{alert.patientId}</p>
              </div>
              {selectedAlertId === alert.id && <ChevronRight className="w-3 h-3 text-blue-400 shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* Footer stats */}
      <div className="border-t border-slate-100 px-4 py-3 space-y-2">
        <div className="flex items-center gap-2 text-slate-500">
          <Users className="w-3 h-3" />
          <span style={{ fontSize: '11px' }}>28 patients monitored</span>
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <CheckCircle className="w-3 h-3 text-emerald-500" />
          <span style={{ fontSize: '11px' }}>23 stable · Last 24h</span>
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <Clock className="w-3 h-3" />
          <span style={{ fontSize: '11px' }}>Updated 2 min ago</span>
        </div>
      </div>
    </aside>
  );
}
