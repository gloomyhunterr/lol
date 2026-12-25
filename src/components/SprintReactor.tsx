"use client";

import { Clock, Gavel, Pause, Play, RotateCcw, Target } from "lucide-react";
import { COACH_PERSONAS, SUPPORTED_LANGUAGES } from "@/lib/personas";
import type { CoachPersonaId, SupportedLanguageCode } from "@/lib/types";

const QUICK_GOALS = [
  "Write webhook route handler + passing unit test",
  "Finish UI responsive fixes & verify build",
  "Solve 2 array/graph DSA problems cleanly",
];

const TIMER_PRESETS = [
  { label: "15s Demo", seconds: 15 },
  { label: "5m Sprint", seconds: 300 },
  { label: "15m Focus", seconds: 900 },
  { label: "25m Deep", seconds: 1500 },
];

interface SprintReactorProps {
  sprintGoal: string;
  onSprintGoalChange: (goal: string) => void;
  durationSeconds: number;
  remainingSeconds: number;
  timerRunning: boolean;
  timerExpired: boolean;
  onSelectDuration: (seconds: number) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onEndAndPleadNow: () => void;
  personaId: CoachPersonaId;
  onPersonaChange: (id: CoachPersonaId) => void;
  languageCode: SupportedLanguageCode;
  onLanguageChange: (code: SupportedLanguageCode) => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SprintReactor({
  sprintGoal,
  onSprintGoalChange,
  durationSeconds,
  remainingSeconds,
  timerRunning,
  timerExpired,
  onSelectDuration,
  onToggleTimer,
  onResetTimer,
  onEndAndPleadNow,
  personaId,
  onPersonaChange,
  languageCode,
  onLanguageChange,
}: SprintReactorProps) {
  const progressPct =
    durationSeconds > 0
      ? Math.max(0, Math.min(100, ((durationSeconds - remainingSeconds) / durationSeconds) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Stage 1: Sprint Goal & Clock */}
      <section className="docket-card p-5">
        <div className="mb-3 flex items-center justify-between border-b-2 border-[#14110F] pb-2.5">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[#FF4D00]" aria-hidden="true" />
            <h2 className="font-display text-lg font-extrabold tracking-tight">
              01 · SPRINT COMMITMENT
            </h2>
          </div>
          <span className="font-mono-tabular text-[11px] font-bold uppercase text-[#5A534C]">
            LOCK IN ONE ARTIFACT
          </span>
        </div>

        <label htmlFor="sprint-goal-input" className="block text-xs font-bold uppercase tracking-wider text-[#5A534C]">
          What will you genuinely finish before the gavel drops?
        </label>
        <input
          id="sprint-goal-input"
          type="text"
          value={sprintGoal}
          maxLength={280}
          onChange={(e) => onSprintGoalChange(e.target.value)}
          placeholder="e.g., Ship Stripe webhook verifier + 2 passing Vitest specs"
          className="mt-1.5 w-full border-2 border-[#14110F] bg-[#FBF8F3] px-3 py-2.5 text-sm font-medium text-[#14110F] placeholder:text-[#5A534C]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D00]"
        />

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {QUICK_GOALS.map((goal) => (
            <button
              key={goal}
              type="button"
              onClick={() => onSprintGoalChange(goal)}
              className="border border-[#14110F] bg-[#F4EEE4] px-2 py-1 text-[11px] font-semibold text-[#14110F] transition-colors hover:bg-[#FFF0E8]"
            >
              + {goal}
            </button>
          ))}
        </div>

        {/* Countdown Clock */}
        <div
          className={`mt-5 border-2 border-[#14110F] p-4 transition-colors ${
            timerExpired ? "bg-[#FEF2F2]" : "bg-[#14110F] text-[#FBF8F3]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Clock
                className={`h-4 w-4 ${timerExpired ? "text-[#D92D20]" : "text-[#FF4D00]"}`}
                aria-hidden="true"
              />
              <span
                className={`font-mono-tabular text-[11px] font-bold uppercase tracking-wider ${
                  timerExpired ? "text-[#D92D20]" : "text-[#FBF8F3]/80"
                }`}
              >
                {timerExpired
                  ? "TIME UP · PLEAD TO THE COURT NOW"
                  : timerRunning
                    ? "SPRINT CLOCK RUNNING"
                    : "SELECT SPRINT TIMER"}
              </span>
            </div>

            <div className="flex flex-wrap gap-1">
              {TIMER_PRESETS.map((preset) => (
                <button
                  key={preset.seconds}
                  type="button"
                  onClick={() => onSelectDuration(preset.seconds)}
                  className={`border px-2 py-0.5 font-mono-tabular text-[11px] font-bold transition-colors ${
                    durationSeconds === preset.seconds
                      ? "border-[#FF4D00] bg-[#FF4D00] text-white"
                      : timerExpired
                        ? "border-[#14110F] bg-white text-[#14110F]"
                        : "border-[#FBF8F3]/30 bg-transparent text-[#FBF8F3] hover:border-[#FF4D00]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div
              className={`font-mono-tabular text-4xl font-bold tracking-tight sm:text-5xl ${
                timerExpired ? "text-[#D92D20]" : "text-[#FBF8F3]"
              }`}
              aria-live="off"
            >
              {formatClock(remainingSeconds)}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onToggleTimer}
                className="docket-btn flex items-center gap-1.5 bg-[#FF4D00] px-3 py-2 text-xs font-bold text-white"
              >
                {timerRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>{remainingSeconds < durationSeconds ? "Resume" : "Start Sprint"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onEndAndPleadNow}
                className="docket-btn flex items-center gap-1.5 bg-[#FBF8F3] px-3 py-2 text-xs font-bold text-[#14110F]"
                title="Jump straight to accountability tribunal"
              >
                <Gavel className="h-3.5 w-3.5 text-[#FF4D00]" aria-hidden="true" />
                <span>Plead Now</span>
              </button>

              <button
                type="button"
                onClick={onResetTimer}
                aria-label="Reset sprint timer"
                className="docket-btn flex items-center justify-center bg-white px-2.5 py-2 text-xs font-bold text-[#14110F]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden border border-[#14110F] bg-[#FBF8F3]/20">
            <div
              className={`h-full transition-all duration-300 ${
                timerExpired ? "bg-[#D92D20]" : "bg-[#FF4D00]"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Judge Persona & Native Language */}
      <section className="docket-card p-5">
        <div className="mb-3 flex items-center justify-between border-b-2 border-[#14110F] pb-2.5">
          <h2 className="font-display text-lg font-extrabold tracking-tight">
            02 · JUDGE BENCH & VOICE
          </h2>
          <span className="font-mono-tabular text-[11px] font-bold uppercase text-[#5A534C]">
            BULBUL TTS · 8 LANGUAGES
          </span>
        </div>

        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#5A534C]">
          Presiding Coach Persona
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {COACH_PERSONAS.map((persona) => {
            const active = persona.id === personaId;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => onPersonaChange(persona.id)}
                className={`border-2 border-[#14110F] p-3 text-left transition-all ${
                  active
                    ? "bg-[#14110F] text-[#FBF8F3] shadow-[3px_3px_0_#FF4D00]"
                    : "bg-[#FBF8F3] text-[#14110F] hover:bg-[#FFF0E8]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-extrabold">{persona.name}</span>
                  <span
                    className="border border-current px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold"
                    style={{ color: active ? "#FF4D00" : persona.accentColor }}
                  >
                    {persona.badgeText}
                  </span>
                </div>
                <p
                  className={`mt-1 text-xs leading-snug ${
                    active ? "text-[#FBF8F3]/80" : "text-[#5A534C]"
                  }`}
                >
                  {persona.tagline}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <label
            htmlFor="verdict-language-select"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5A534C]"
          >
            Verdict & Voice Language
          </label>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = lang.code === languageCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onLanguageChange(lang.code)}
                  className={`border-2 border-[#14110F] px-2.5 py-1.5 text-left transition-colors ${
                    active
                      ? "bg-[#FF4D00] text-white"
                      : "bg-white text-[#14110F] hover:bg-[#FFF0E8]"
                  }`}
                >
                  <div className="font-mono-tabular text-[10px] font-bold opacity-80">
                    {lang.shortTag} · {lang.nativeLabel}
                  </div>
                  <div className="truncate text-xs font-bold">{lang.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
