import { useState } from 'react';
import { Check, Copy, Download, MonitorDown, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 transition-colors whitespace-nowrap shrink-0"
      >
        <Download size={14} />
        <span>Get Desktop App</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-desktop-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0c131d]/95 p-6 shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/25">
                  <MonitorDown size={18} />
                </span>
                <div>
                  <h2
                    id="install-desktop-title"
                    className="text-base font-bold text-white"
                  >
                    Install Vesper to Your Desktop
                  </h2>
                  <p className="text-xs text-slate-400">
                    Runs as a standalone ad-free desktop app window
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs text-slate-300 leading-relaxed list-decimal list-inside bg-white/5 rounded-xl p-4 border border-white/10">
                <li>
                  Tap the <strong className="text-white">Share</strong> button in Safari.
                </li>
                <li>
                  Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <div className="space-y-3">
                <ol className="space-y-2 text-xs text-slate-300 leading-relaxed list-decimal list-inside bg-white/5 rounded-xl p-4 border border-white/10">
                  <li>
                    Open this app directly in <strong className="text-white">Chrome</strong> or <strong className="text-white">Microsoft Edge</strong> (outside any embedded preview frame).
                  </li>
                  <li>
                    Click the <strong className="text-white">Install Vesper</strong> icon in the right side of the address bar, or open the browser menu (<strong className="text-white">⋮</strong>) → <strong className="text-white">Cast, save, and share → Install page as app</strong>.
                  </li>
                  <li>
                    Check <strong className="text-white">Pin to Desktop / Taskbar</strong> so it launches with its own window and icon.
                  </li>
                </ol>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={typeof window !== 'undefined' ? window.location.origin : ''}
                    aria-label="App URL"
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono rounded-lg bg-black/40 border border-white/10 text-slate-300"
                  />
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors whitespace-nowrap shrink-0"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy Link'}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/15 text-white transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
