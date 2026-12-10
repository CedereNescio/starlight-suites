import React, { useState } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Save,
  Copy,
  Check,
  Upload,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { GameState } from '../game/types';
import { gameStore } from '../game/store';

interface SettingsModalProps {
  state: GameState;
  onToggleMute: () => void;
  onClose: () => void;
  onSaveConfirmed: () => void;
  onRestoreSuccess: () => void;
}

function formatTimestamp(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  onToggleMute,
  onClose,
  onSaveConfirmed,
  onRestoreSuccess,
}) => {
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [exportedPreview, setExportedPreview] = useState<string | null>(null);
  const [restoreInput, setRestoreInput] = useState('');
  const [restoreStatus, setRestoreStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleSaveNow = () => {
    const ts = gameStore.saveNow(true);
    setSavedFeedback(`Saved at ${formatTimestamp(ts)}`);
    onSaveConfirmed();
    window.setTimeout(() => setSavedFeedback(null), 3000);
  };

  const handleCopyCode = async () => {
    const code = gameStore.exportCode();
    setExportedPreview(code);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 2500);
        return;
      }
    } catch {
      // Fallback below
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleRestore = () => {
    const res = gameStore.restoreFromSaveCode(restoreInput);
    if (res.ok) {
      setRestoreStatus({ type: 'success', message: 'Hotel save restored! Welcome back!' });
      setRestoreInput('');
      onRestoreSuccess();
    } else {
      setRestoreStatus({ type: 'error', message: res.error });
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1B1210]/70 backdrop-blur-[2px] p-3"
      data-testid="settings-modal"
    >
      <div className="w-full max-w-[360px] max-h-[88dvh] flex flex-col bg-[#FFF8EB] cartoon-panel rounded-3xl overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#FDE68A] border-b-[3px] border-[#2D1E1A]">
          <div>
            <h2 className="font-display font-bold text-lg text-[#2D1E1A] leading-none">
              Settings & Save
            </h2>
            <p className="text-[11px] font-bold text-[#6B4F44] mt-0.5">
              Save Schema v{state.saveVersion} • Auto-saves every 3s
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            data-testid="btn-close-settings"
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#FFF8EB] cartoon-border-sm cursor-pointer"
          >
            <X className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Audio Toggle */}
          <div className="bg-white cartoon-border-sm rounded-2xl p-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {state.muted ? (
                <VolumeX className="w-5 h-5 text-[#EF4444] stroke-[2.5]" />
              ) : (
                <Volume2 className="w-5 h-5 text-[#22C55E] stroke-[2.5]" />
              )}
              <div>
                <div className="font-display font-bold text-sm text-[#2D1E1A]">Sound Effects</div>
                <div className="text-[11px] font-bold text-[#6B4F44]">
                  {state.muted ? 'Muted' : 'Chimes & coins enabled'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              data-testid="btn-settings-mute"
              className={`min-w-[74px] min-h-[44px] px-3 rounded-xl font-display font-bold text-xs cartoon-btn cursor-pointer ${
                state.muted ? 'bg-[#E5E7EB] text-[#4B5563]' : 'bg-[#22C55E] text-white'
              }`}
            >
              {state.muted ? 'OFF' : 'ON'}
            </button>
          </div>

          {/* Save & Backup Section */}
          <div className="bg-[#FEF9C3] cartoon-border-sm rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803D] stroke-[2.5]" />
                <span className="font-display font-bold text-sm text-[#2D1E1A]">
                  Save & Backup
                </span>
              </div>
              <span className="text-[10px] font-extrabold text-[#6B4F44]">
                Last: {formatTimestamp(state.lastSavedAt)}
              </span>
            </div>

            {/* Save Now Button */}
            <button
              type="button"
              onClick={handleSaveNow}
              data-testid="btn-save-now"
              className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#22C55E] text-white rounded-xl font-display font-bold text-sm cartoon-btn cursor-pointer"
            >
              <Save className="w-4 h-4 stroke-[2.5]" />
              {savedFeedback ? savedFeedback : 'Save Now'}
            </button>

            {/* Copy Save Code */}
            <button
              type="button"
              onClick={handleCopyCode}
              data-testid="btn-copy-save-code"
              className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#38BDF8] text-[#2D1E1A] rounded-xl font-display font-bold text-sm cartoon-btn cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  Save Code Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 stroke-[2.5]" />
                  Copy Save Code
                </>
              )}
            </button>

            {exportedPreview && (
              <div className="bg-white/90 border-2 border-[#2D1E1A] rounded-xl p-2">
                <div className="text-[10px] font-extrabold text-[#6B4F44] mb-1">
                  Your Save Code (tap to select if needed):
                </div>
                <textarea
                  readOnly
                  value={exportedPreview}
                  rows={2}
                  onFocus={(e) => e.currentTarget.select()}
                  data-testid="exported-save-code"
                  className="w-full text-[10px] font-mono bg-[#FFF8EB] border border-[#2D1E1A]/30 rounded-lg p-1.5 text-[#2D1E1A] resize-none select-text"
                />
              </div>
            )}

            {/* Restore Save Code */}
            <div className="pt-1 border-t-2 border-[#2D1E1A]/15 space-y-2">
              <label
                htmlFor="restore-save-input"
                className="block font-display font-bold text-xs text-[#2D1E1A]"
              >
                Restore Save Code
              </label>
              <textarea
                id="restore-save-input"
                value={restoreInput}
                onChange={(e) => {
                  setRestoreInput(e.target.value);
                  setRestoreStatus(null);
                }}
                placeholder="Paste your SS2:... save code here"
                rows={2}
                data-testid="input-restore-save-code"
                className="w-full text-xs font-mono bg-white border-2 border-[#2D1E1A] rounded-xl p-2 text-[#2D1E1A] resize-none select-text"
              />
              <button
                type="button"
                onClick={handleRestore}
                data-testid="btn-restore-save-code"
                className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#F97316] text-white rounded-xl font-display font-bold text-sm cartoon-btn cursor-pointer"
              >
                <Upload className="w-4 h-4 stroke-[2.5]" />
                Restore Save Code
              </button>

              {restoreStatus && (
                <div
                  data-testid="restore-status"
                  className={`text-xs font-extrabold rounded-xl px-3 py-2 border-2 border-[#2D1E1A] ${
                    restoreStatus.type === 'success'
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : 'bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {restoreStatus.message}
                </div>
              )}
            </div>

            {/* Friendly Safari / Chrome Tip */}
            <div className="flex items-start gap-2 bg-[#FFF8EB] border-2 border-[#2D1E1A]/25 rounded-xl p-2.5">
              <Smartphone className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <p className="text-[11px] font-bold text-[#6B4F44] leading-snug">
                Tip: Play in Safari or Chrome (or Add to Home Screen) so your phone keeps your
                hotel saved between visits.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
