import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { InboxIcon } from 'lucide-react';
import { AlertCard } from '../components/AlertCard';
import { LeftPanel } from '../components/LeftPanel';
import { QuickDetailView } from '../components/QuickDetailView';
import { TopNav } from '../components/TopNav';
import { mockAlerts } from '../data/alerts';

type FilterTab = 'all' | 'red' | 'yellow';

export function AlertCenter() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(mockAlerts[0]?.id ?? null);

  const filteredAlerts =
    activeTab === 'all'
      ? mockAlerts
      : mockAlerts.filter(a => a.level === activeTab);

  // Sort: red first, then by most recent (minutesAgo asc)
  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    if (a.level !== b.level) return a.level === 'red' ? -1 : 1;
    return a.minutesAgo - b.minutesAgo;
  });

  const selectedAlert = mockAlerts.find(a => a.id === selectedAlertId) ?? null;
  const redCount = mockAlerts.filter(a => a.level === 'red').length;

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      <TopNav alertCount={mockAlerts.length} />

      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel */}
        <LeftPanel
          alerts={mockAlerts}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          selectedAlertId={selectedAlertId}
          onAlertSelect={setSelectedAlertId}
        />

        {/* Center Panel — Alert Feed */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Sub-header */}
          <div className="bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between shrink-0">
            <div>
              <h1 className="text-slate-900" style={{ fontSize: '14px', fontWeight: 600 }}>
                Alert Feed
                {activeTab !== 'all' && (
                  <span
                    className={`ml-2 px-2 py-0.5 rounded text-white ${
                      activeTab === 'red' ? 'bg-red-500' : 'bg-amber-400'
                    }`}
                    style={{ fontSize: '10px', fontWeight: 700 }}
                  >
                    {activeTab === 'red' ? 'RED ONLY' : 'YELLOW ONLY'}
                  </span>
                )}
              </h1>
              <p className="text-slate-500" style={{ fontSize: '11px' }}>
                {sortedAlerts.length} alert{sortedAlerts.length !== 1 ? 's' : ''} · Sorted by severity, then recency
              </p>
            </div>
            <div className="flex items-center gap-2">
              {redCount > 0 && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-red-50 border border-red-200 rounded">
                  <motion.span
                    className="w-2 h-2 rounded-full bg-red-500"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  <span className="text-red-700" style={{ fontSize: '11px', fontWeight: 600 }}>
                    {redCount} Critical
                  </span>
                </div>
              )}
              <div className="text-slate-400" style={{ fontSize: '11px' }}>
                Auto-refreshing · Live
              </div>
            </div>
          </div>

          {/* Feed */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {sortedAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                <InboxIcon className="w-10 h-10 mb-3 opacity-30" />
                <p style={{ fontSize: '14px' }}>No alerts in this category</p>
              </div>
            ) : (
              <AnimatePresence>
                <div className="space-y-3 max-w-2xl">
                  {sortedAlerts.map(alert => (
                    <AlertCard
                      key={alert.id}
                      alert={alert}
                      isSelected={selectedAlertId === alert.id}
                      onClick={() => setSelectedAlertId(alert.id)}
                      onViewDetail={() => navigate(`/alerts/${alert.id}`)}
                    />
                  ))}
                </div>
              </AnimatePresence>
            )}
          </div>
        </main>

        {/* Right Panel — Quick Detail View */}
        <aside className="w-[360px] shrink-0 border-l border-slate-200 bg-white flex flex-col overflow-hidden">
          {selectedAlert ? (
            <QuickDetailView
              alert={selectedAlert}
              onViewFullDetail={() => navigate(`/alerts/${selectedAlert.id}`)}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 px-6 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                <InboxIcon className="w-6 h-6 opacity-40" />
              </div>
              <p style={{ fontSize: '13px', fontWeight: 500 }}>Select an alert</p>
              <p className="text-slate-400 mt-1" style={{ fontSize: '12px' }}>
                Click any alert card to view the detailed breakdown here.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
