import React, { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Download, Smartphone, X } from 'lucide-react';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[5px] bg-amber-500 hover:bg-amber-400 text-[#0c100e] font-mono text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-[5px] border border-amber-500/40 bg-amber-500/10 text-amber-300 font-mono text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-xl sm:rounded-lg bg-[#131916] border border-[#27342d] p-5 text-[#e6ece8] space-y-4 shadow-2xl pb-safe"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 rounded-full bg-[#374a40] mx-auto -mt-1 sm:hidden" />
              <div className="flex items-center justify-between pb-2 border-b border-[#27342d]">
                <h3 className="font-mono text-sm font-bold text-[#f0f5f2]">Install on iOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center text-[#8ea095] hover:text-[#f0f5f2] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[#c8d4cd]">
                <li>1. Tap the <strong className="text-[#f0f5f2]">Share</strong> icon in Safari.</li>
                <li>2. Select <strong className="text-[#f0f5f2]">Add to Home Screen</strong>.</li>
                <li>3. Tap <strong className="text-[#f0f5f2]">Add</strong> to confirm.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-[5px] bg-amber-500 text-[#0c100e] font-mono text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
