import React from 'react';
import { getRawSaveForRecovery } from '../game/saveManager';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  copied: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      copied: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected error while loading Starlight Suites.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[Starlight Suites] Caught render error:', error, info);
  }

  handleCopySave = async (): Promise<void> => {
    const raw = getRawSaveForRecovery();
    if (!raw) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(raw);
      }
      this.setState({ copied: true });
      window.setTimeout(() => this.setState({ copied: false }), 2500);
    } catch {
      this.setState({ copied: true });
    }
  };

  handleReload = (): void => {
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(Date.now()));
    window.location.replace(url.toString());
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const rawBackup = getRawSaveForRecovery();

    return (
      <div className="min-h-[100dvh] w-screen bg-[#1B1210] flex items-center justify-center p-4">
        <div className="w-full max-w-[360px] bg-[#FFF8EB] cartoon-panel rounded-3xl p-5 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FEE2E2] cartoon-border-sm flex items-center justify-center text-2xl">
            🛠️
          </div>
          <h1 className="font-display font-bold text-xl text-[#2D1E1A]">
            Oops! Hotel Hiccup
          </h1>
          <p className="text-xs font-bold text-[#6B4F44] leading-snug">
            Don&apos;t worry — your hotel save is safe! Try reloading below or copy your backup
            save first.
          </p>

          <div className="bg-[#FEE2E2] border-2 border-[#2D1E1A] rounded-xl p-2.5 text-left">
            <div className="text-[10px] font-black text-[#991B1B] uppercase">Error Details</div>
            <div className="text-[11px] font-mono text-[#7F1D1D] break-words mt-0.5">
              {this.state.errorMessage}
            </div>
          </div>

          {rawBackup && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={this.handleCopySave}
                className="w-full min-h-[44px] rounded-xl bg-[#38BDF8] text-[#2D1E1A] font-display font-bold text-sm cartoon-btn cursor-pointer"
              >
                {this.state.copied ? 'Save Backup Copied!' : 'Copy Save Backup'}
              </button>
              <textarea
                readOnly
                value={rawBackup}
                rows={2}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full text-[10px] font-mono bg-white border-2 border-[#2D1E1A] rounded-xl p-1.5 text-[#2D1E1A] resize-none select-text"
              />
            </div>
          )}

          <button
            type="button"
            onClick={this.handleReload}
            className="w-full min-h-[46px] rounded-xl bg-[#22C55E] text-white font-display font-bold text-sm cartoon-btn cursor-pointer"
          >
            Reload Starlight Suites
          </button>
        </div>
      </div>
    );
  }
}
