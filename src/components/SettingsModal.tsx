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
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { GameState } from '../game/types';
import { gameStore } from '../game/store';

interface SettingsModalProps {
  state: GameState;
  onToggleMute: () => void;
  onClose: () => void;
  onSaveConfirmed: () => void;
  onRestoreSuccess: () => void;
  onWipeSave: () => void;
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
  onWipeSave,
}) => {
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [exportedPreview, setExportedPreview] = useState<string | null>(null);
  const [restoreInput, setRestoreInput] = useState('');
  const [restoreStatus, setRestoreStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0);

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
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1B1210]/70 backdrop-blur-[2px] px-3 safe-modal-inset"
      data-testid="settings-modal"
    >
      <div className="relative w-full max-w-[360px] max-h-full flex flex-col bg-[#FFF8EB] cartoon-panel rounded-3xl overflow-hidden animate-pop-in">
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
                placeholder="Paste your SS3:... or SS2:... save code here"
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

            {/* Separated Danger Zone: Wipe Save / Start Fresh */}
            <div className="pt-3 mt-2 border-t-2 border-dashed border-[#DC2626]/40">
              <button
                type="button"
                onClick={() => setWipeStep(1)}
                data-testid="btn-wipe-save-start"
                className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#EF4444] text-white rounded-xl font-display font-bold text-xs cartoon-btn cursor-pointer"
              >
                <Trash2 className="w-4 h-4 stroke-[2.5]" />
                Reset / Start Fresh
              </button>
            </div>
          </div>
        </div>

        {/* Two-Step Wipe Save Confirmation Overlay */}
        {wipeStep > 0 && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#1B1210]/80 p-4"
            data-testid="wipe-confirm-modal"
          >
            <div className="w-full max-w-[310px] bg-[#FFF8EB] cartoon-panel rounded-3xl p-4 text-center space-y-3 animate-pop-in">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FEE2E2] cartoon-border-sm flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-[#DC2626] stroke-[2.5]" />
              </div>

              {wipeStep === 1 ? (
                <>
                  <h3 className="font-display font-bold text-lg text-[#2D1E1A]">
                    Reset Your Hotel?
                  </h3>
                  <p className="text-xs font-bold text-[#6B4F44] leading-snug">
                    This will permanently erase your hotel, rooms, and VIP Guestbook on this
                    device. Tip: Copy your Save Code above first if you want a backup.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setWipeStep(0)}
                      data-testid="btn-wipe-cancel"
                      className="min-h-[44px] rounded-xl bg-[#E5E7EB] text-[#2D1E1A] font-display font-bold text-xs cartoon-btn cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setWipeStep(2)}
                      data-testid="btn-wipe-continue"
                      className="min-h-[44px] rounded-xl bg-[#EF4444] text-white font-display font-bold text-xs cartoon-btn cursor-pointer"
                    >
                      Continue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="font-display font-bold text-lg text-[#DC2626]">
                    Final Confirmation
                  </h3>
                  <p className="text-xs font-bold text-[#6B4F44] leading-snug">
                    Are you 100% sure? Your current hotel will be cleared immediately and you will
                    return to the Grand Opening Ribbon Cut.
                  </p>
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setWipeStep(0);
                        onWipeSave();
                      }}
                      data-testid="btn-wipe-confirm-final"
                      className="w-full min-h-[46px] rounded-xl bg-[#DC2626] text-white font-display font-bold text-xs cartoon-btn cursor-pointer"
                    >
                      Yes, Wipe Save & Start Fresh
                    </button>
                    <button
                      type="button"
                      onClick={() => setWipeStep(0)}
                      className="w-full min-h-[44px] rounded-xl bg-[#E5E7EB] text-[#2D1E1A] font-display font-bold text-xs cartoon-btn cursor-pointer"
                    >
                      Keep My Hotel
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
