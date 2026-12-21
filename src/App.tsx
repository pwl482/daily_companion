import { useState } from 'react';
import { AppData } from './types';
import { loadAppData, saveAppData } from './utils/storage';
import { Header } from './components/common/Header';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { FinanceInputTab } from './components/finances/FinanceInputTab';
import { FinanceEvalTab } from './components/finances/FinanceEvalTab';
import { TrackerBoard } from './components/tracker/TrackerBoard';
import { Euro, BarChart3, CheckSquare, CalendarDays } from 'lucide-react';

export type MainTab = 'expenses' | 'trends' | 'tasks' | 'events';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<MainTab>('expenses');

  const handleUpdateData = (newData: AppData) => {
    setData(newData);
    saveAppData(newData);
  };

  const activeTasksCount = data.tasks.filter((t) => t.lane !== 'done').length;
  const activeEventsCount = data.events.filter((e) => e.lane !== 'done').length;

  return (
    <div className="min-h-screen bg-[#0c100e] text-[#e6ece8] flex flex-col font-sans">
      <OfflineIndicator />

      <Header
        data={data}
        onUpdateData={handleUpdateData}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {activeTab === 'expenses' && (
          <FinanceInputTab data={data} onUpdateData={handleUpdateData} />
        )}

        {activeTab === 'trends' && (
          <FinanceEvalTab data={data} />
        )}

        {activeTab === 'tasks' && (
          <TrackerBoard
            key="tasks-board"
            mode="task"
            items={data.tasks}
            onUpdateItems={(next) => handleUpdateData({ ...data, tasks: next })}
          />
        )}

        {activeTab === 'events' && (
          <TrackerBoard
            key="events-board"
            mode="event"
            items={data.events}
            onUpdateItems={(next) => handleUpdateData({ ...data, events: next })}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (4 roomy thumb-friendly tabs) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0c100e]/95 backdrop-blur-md border-t border-[#27342d] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTab === 'expenses' ? 'text-amber-400' : 'text-[#7c9084]'
            }`}
          >
            <Euro className="w-5 h-5" />
            <span className="font-mono text-[10px] font-medium">Expenses</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('trends')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTab === 'trends' ? 'text-amber-400' : 'text-[#7c9084]'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="font-mono text-[10px] font-medium">Trends</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTab === 'tasks' ? 'text-amber-400' : 'text-[#7c9084]'
            }`}
          >
            <span className="relative">
              <CheckSquare className="w-5 h-5" />
              {activeTasksCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 font-mono text-[9px] font-bold text-amber-400 tabular-nums">
                  {activeTasksCount > 9 ? '9+' : activeTasksCount}
                </span>
              )}
            </span>
            <span className="font-mono text-[10px] font-medium">Tasks</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTab === 'events' ? 'text-amber-400' : 'text-[#7c9084]'
            }`}
          >
            <span className="relative">
              <CalendarDays className="w-5 h-5" />
              {activeEventsCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 font-mono text-[9px] font-bold text-emerald-400 tabular-nums">
                  {activeEventsCount > 9 ? '9+' : activeEventsCount}
                </span>
              )}
            </span>
            <span className="font-mono text-[10px] font-medium">Events</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
