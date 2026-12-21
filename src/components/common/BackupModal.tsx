import React, { useRef, useState } from 'react';
import { AppData } from '../../types';
import { exportDataAsJson, importDataFromJson, EMPTY_APP_DATA } from '../../utils/storage';
import { Download, Upload, Trash2, X, Check, AlertCircle } from 'lucide-react';

interface BackupModalProps {
  data: AppData;
  onUpdateData: (newData: AppData) => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ data, onUpdateData, onClose }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleExport = () => {
    try {
      exportDataAsJson(data);
      setStatus({ type: 'ok', text: 'Backup downloaded as JSON.' });
      setTimeout(() => setStatus(null), 3000);
    } catch {
      setStatus({ type: 'err', text: 'Could not export backup.' });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const imported = importDataFromJson(text);
        onUpdateData(imported);
        setStatus({ type: 'ok', text: 'Backup restored successfully.' });
        setTimeout(() => setStatus(null), 3000);
      } catch (err: unknown) {
        setStatus({ type: 'err', text: (err as Error).message || 'Invalid JSON backup.' });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirmClear = () => {
    onUpdateData(EMPTY_APP_DATA);
    setConfirmClear(false);
    setStatus({ type: 'ok', text: 'All local data cleared.' });
    setTimeout(() => setStatus(null), 3000);
  };

  const counts = `${data.expenses.length} expenses · ${data.recurring.length} recurring · ${data.tasks.length} tasks · ${data.events.length} events`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm bg-[#131916] border border-[#27342d] rounded-t-xl sm:rounded-lg p-5 text-[#e6ece8] space-y-4 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#374a40] mx-auto -mt-1 sm:hidden" />

        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#27342d]">
          <div>
            <h3 className="font-mono text-sm font-bold text-[#f0f5f2]">Local Data</h3>
            <p className="text-xs font-mono text-[#7c9084] mt-0.5 tabular-nums">{counts}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 flex items-center justify-center text-[#8ea095] hover:text-[#f0f5f2] rounded-[5px] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {status && (
          <div
            className={`px-3 py-2.5 rounded-[5px] border text-xs font-mono flex items-center gap-2 ${
              status.type === 'ok'
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                : 'bg-red-950/50 border-red-500/40 text-red-300'
            }`}
          >
            {status.type === 'ok' ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{status.text}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="w-full min-h-[46px] px-4 rounded-[5px] bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-[#0c100e] font-mono text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Export JSON Backup</span>
            <Download className="w-4 h-4" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[46px] px-4 rounded-[5px] bg-[#1a231e] hover:bg-[#222e27] border border-[#27342d] text-[#e6ece8] font-mono text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Import JSON Backup</span>
            <Upload className="w-4 h-4 text-amber-400" />
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="w-full min-h-[44px] px-4 rounded-[5px] border border-[#27342d] hover:border-red-500/50 hover:bg-red-950/30 text-[#8ea095] hover:text-red-300 font-mono text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>Clear All Data</span>
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <div className="p-3 rounded-[5px] border border-red-500/40 bg-red-950/25 space-y-2.5">
              <p className="text-xs text-red-200">Delete all saved expenses, tasks, and events?</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[40px] rounded-[5px] bg-[#1a231e] border border-[#27342d] text-xs font-mono text-[#d6e0da] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="min-h-[40px] rounded-[5px] bg-red-500 hover:bg-red-400 text-[#0c100e] text-xs font-mono font-bold cursor-pointer"
                >
                  Delete All
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
