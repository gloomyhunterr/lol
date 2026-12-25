"use client";

import { Flame, Gavel, KeyRound, ShieldCheck } from "lucide-react";

interface CourtHeaderProps {
  streakCount: number;
  serverKeyAvailable: boolean;
  hasByokKey: boolean;
  onOpenKeyVault: () => void;
}

export function CourtHeader({
  streakCount,
  serverKeyAvailable,
  hasByokKey,
  onOpenKeyVault,
}: CourtHeaderProps) {
  const keyStatusText = hasByokKey
    ? "BYOK Key Armed (Session)"
    : serverKeyAvailable
      ? "Local .env Key Ready"
      : "Zero-Credit Demo · Add Key for Live";

  const keyReady = hasByokKey || serverKeyAvailable;

  return (
    <header className="border-b-2 border-[#14110F] bg-[#FBF8F3]">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="docket-card-sm flex h-12 w-12 shrink-0 items-center justify-center bg-[#FF4D00] text-white">
            <Gavel className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#14110F] sm:text-3xl">
                KAAMKAR
              </h1>
              <span className="border-2 border-[#14110F] bg-[#14110F] px-2 py-0.5 font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#FBF8F3]">
                THE FOCUS COURTROOM
              </span>
              <span className="border border-[#14110F] bg-[#FFF0E8] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#FF4D00]">
                TRACK 05 · STOP PROCRASTINATING
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-[#5A534C] sm:text-sm">
              Tell Sarvam what you shipped in your language. No vague excuses survive{" "}
              <span className="font-semibold text-[#14110F]">Saaras · Prism · Clef · 105B · Bulbul · Mayura</span>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="docket-card-sm flex items-center gap-1.5 bg-[#FFF0E8] px-3 py-1.5 font-mono-tabular text-xs font-bold text-[#14110F]"
            title="Consecutive shipped sprints"
          >
            <Flame
              className={`h-4 w-4 ${streakCount > 0 ? "text-[#FF4D00]" : "text-[#5A534C]"}`}
              aria-hidden="true"
            />
            <span>{streakCount}</span>
            <span className="text-[11px] font-semibold text-[#5A534C]">SHIP STREAK</span>
          </div>

          <button
            type="button"
            onClick={onOpenKeyVault}
            className={`docket-btn flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold ${
              keyReady
                ? "bg-[#ECFDF3] text-[#127A4B]"
                : "bg-[#FFFFFF] text-[#14110F] hover:bg-[#FFF0E8]"
            }`}
          >
            {keyReady ? (
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <KeyRound className="h-4 w-4 shrink-0 text-[#FF4D00]" aria-hidden="true" />
            )}
            <span>{keyStatusText}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
