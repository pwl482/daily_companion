import React, { useState } from 'react';
import { PWAInstallButton } from './PWAInstallButton';
import { BackupModal } from './BackupModal';
import { AppData } from '../../types';
import { Archive } from 'lucide-react';
import type { MainTab } from '../../App';

interface HeaderProps {
  data: AppData;
  onUpdateData: (newData: AppData) => void;
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

const NAV_ITEMS: { id: MainTab; label: string }[] = [
  { id: 'expenses', label: 'Expenses' },
  { id: 'trends', label: 'Trends' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'events', label: 'Events' },
];

export const Header: React.FC<HeaderProps> = ({
  data,
  onUpdateData,
  activeTab,
  onSelectTab,
}) => {
  const [showBackupModal, setShowBackupModal] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 h-13 bg-[#0c100e]/92 backdrop-blur-md border-b border-[#27342d]">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('expenses')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
            aria-label="TermLog Home"
          >
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="TermLog Logo"
              width={26}
              height={26}
              className="w-6.5 h-6.5 rounded-[5px] shrink-0"
            />
            <span className="font-mono font-bold text-[15px] tracking-tight text-[#f0f5f2] whitespace-nowrap">
              TermLog
            </span>
          </button>

          {/* Zone 2: Desktop nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative h-13 px-1 text-sm font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-amber-400'
                      : 'text-[#8ea095] hover:text-[#e6ece8]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-amber-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Backup + PWA install */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setShowBackupModal(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[36px] min-w-[36px] px-2.5 sm:px-3 rounded-[5px] border border-[#27342d] bg-[#131916] hover:bg-[#1a231e] hover:border-[#374a40] text-[#d6e0da] font-mono text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Backup and restore data"
            >
              <Archive className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Backup</span>
            </button>
          </div>
        </div>
      </header>

      {showBackupModal && (
        <BackupModal
          data={data}
          onUpdateData={onUpdateData}
          onClose={() => setShowBackupModal(false)}
        />
      )}
    </>
  );
};
