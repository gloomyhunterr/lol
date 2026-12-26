"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Languages,
  Loader2,
  Pause,
  Play,
  Scale,
  ShieldAlert,
  Volume2,
} from "lucide-react";
import { formatShareVerdictText } from "@/lib/excuse-radar";
import { SUPPORTED_LANGUAGES, getPersonaById } from "@/lib/personas";
import { downloadVerdictCardPng } from "@/lib/verdict-share-card";
import type { JudgeResult, SupportedLanguageCode } from "@/lib/types";

interface VerdictStageProps {
  result: JudgeResult | null;
  canRunLive: boolean;
  onTranslateVerdict: (targetLang: SupportedLanguageCode) => Promise<{
    translatedHeadline: string;
    translatedRoastText: string;
    translatedNextStep: string;
  } | null>;
  onOpenKeyVault: () => void;
}

export function VerdictStage({
  result,
  canRunLive,
  onTranslateVerdict,
  onOpenKeyVault,
}: VerdictStageProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [translateTarget, setTranslateTarget] = useState<SupportedLanguageCode>("en-IN");
  const [translating, setTranslating] = useState(false);
  const [translatedBlock, setTranslatedBlock] = useState<{
    lang: SupportedLanguageCode;
    headline: string;
    text: string;
    nextStep: string;
  } | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    setTranslatedBlock(null);
    setTranslateError(null);
    setIsPlaying(false);
    setCopiedSummary(false);

    if (result?.languageCode) {
      setTranslateTarget(result.languageCode === "en-IN" ? "hi-IN" : "en-IN");
    }

    if (result?.audioUrl && audioRef.current) {
      audioRef.current.src = result.audioUrl;
      void audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [result]);

  if (!result) {
    return (
      <section className="docket-card flex flex-col justify-between bg-[#F4EEE4] p-6">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#14110F] pb-3">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#FF4D00]" aria-hidden="true" />
            <h2 className="font-display text-lg font-extrabold">
              04 · COURTROOM VERDICT & TELEMETRY
            </h2>
          </div>
          <span className="font-mono-tabular text-[11px] font-bold uppercase text-[#5A534C]">
            AWAITING PLEA
          </span>
        </div>

        <div className="my-6 space-y-2 text-center">
          <p className="font-display text-2xl font-extrabold text-[#14110F]">
            Submit your plea or fire a Zero-Credit Demo above.
          </p>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[#5A534C] sm:text-sm">
            Sarvam Prism / Clef scores your excuse probability down to the decimal, Sarvam 105B
            delivers your personalized courtroom verdict, and Bulbul speaks it aloud in your chosen Indian voice.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 border-t-2 border-[#14110F] pt-3 font-mono-tabular text-[11px] font-bold text-[#5A534C]">
          <div>SAARAS v4 STT</div>
          <div className="text-center">PRISM / CLEF JUDGE</div>
          <div className="text-right">BULBUL + MAYURA</div>
        </div>
      </section>
    );
  }

  const isBusted = result.verdict === "BUSTED";
  const persona = getPersonaById(result.personaId);
  const shownHeadline = translatedBlock ? translatedBlock.headline : result.roastHeadline;
  const shownText = translatedBlock ? translatedBlock.text : result.roastText;
  const shownNextStep = translatedBlock ? translatedBlock.nextStep : result.tacticalNextStep;

  function toggleAudio() {
    const el = audioRef.current;
    if (!el || !result?.audioUrl) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      void el.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  }

  async function handleTranslateClick() {
    if (!canRunLive) {
      onOpenKeyVault();
      return;
    }
    setTranslateError(null);
    setTranslating(true);
    try {
      const translated = await onTranslateVerdict(translateTarget);
      if (translated) {
        setTranslatedBlock({
          lang: translateTarget,
          headline: translated.translatedHeadline,
          text: translated.translatedRoastText,
          nextStep: translated.translatedNextStep,
        });
      }
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setTranslating(false);
    }
  }

  return (
    <section
      key={result.id}
      aria-label="Courtroom Verdict"
      className="docket-card bg-white p-5"
    >
      <audio
        ref={audioRef}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        className="hidden"
      />

      {/* Top Stamp & Coach Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#14110F] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border-2 border-[#14110F] bg-[#14110F] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#FBF8F3]">
              {persona.name.toUpperCase()}
            </span>
            <span className="border border-[#14110F] bg-[#F4EEE4] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#14110F]">
              {result.creditsMode === "demo" ? "ZERO-CREDIT DEMO AUDIO" : "LIVE SARVAM VERDICT"}
            </span>
            {result.hasScreenshot && (
              <span className="border border-[#14110F] bg-[#FFF0E8] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#FF4D00]">
                CLEF VISION AUDITED
              </span>
            )}
          </div>
          <h3
            className={`font-display text-xl font-extrabold tracking-tight sm:text-2xl ${
              isBusted ? "text-[#D92D20]" : "text-[#127A4B]"
            }`}
          >
            {shownHeadline}
          </h3>
        </div>

        <div
          className={`animate-stamp-slam shrink-0 border-4 px-4 py-1.5 font-display text-2xl font-extrabold tracking-wider ${
            isBusted
              ? "border-[#D92D20] bg-[#FEF2F2] text-[#D92D20]"
              : "border-[#127A4B] bg-[#ECFDF3] text-[#127A4B]"
          }`}
        >
          {result.verdict}
        </div>
      </div>

      {/* Voice Verdict Audio Player */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-[#14110F] bg-[#14110F] p-3.5 text-[#FBF8F3]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!result.audioUrl}
            onClick={toggleAudio}
            aria-label={isPlaying ? "Pause spoken verdict" : "Play spoken verdict"}
            className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#FBF8F3] bg-[#FF4D00] text-white transition-transform hover:scale-105 disabled:opacity-40"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            )}
          </button>

          <div>
            <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] font-bold text-[#FF4D00]">
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {result.ttsModelUsed.toUpperCase()} · {result.speakerUsed}
              </span>
            </div>
            <p className="text-xs text-[#FBF8F3]/85">
              {result.audioUrl
                ? isPlaying
                  ? "Courtroom audio speaking now…"
                  : "Click Play to hear judge audio verdict"
                : "Text-only fallback (TTS temporarily unavailable)"}
            </p>
          </div>
        </div>

        {/* Animated Equalizer Bars */}
        <div className="flex h-7 items-end gap-1" aria-hidden="true">
          {[0.4, 0.85, 0.6, 1, 0.7, 0.9, 0.5, 0.8].map((scale, i) => (
            <span
              key={i}
              className={`w-1.5 bg-[#FF4D00] ${isPlaying ? "eq-bar" : ""}`}
              style={{
                height: `${Math.round(scale * 26)}px`,
                animationDelay: `${i * 90}ms`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Verdict Spoken Transcript */}
      <div className="mt-4 border-2 border-[#14110F] bg-[#FBF8F3] p-4">
        <p className="text-sm font-semibold leading-relaxed text-[#14110F] sm:text-base">
          “{shownText}”
        </p>
        <p className="mt-2 font-mono-tabular text-xs text-[#5A534C]">
          HEARD PLEA: “{result.transcriptUsed}”
        </p>
      </div>

      {/* Telemetry Bars (Sarvam Prism / Clef Calibrated Outputs) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="border-2 border-[#14110F] bg-white p-3">
          <div className="flex items-center justify-between font-mono-tabular text-[11px] font-bold text-[#5A534C]">
            <span>EXCUSE PROBABILITY</span>
            <span className="text-[#D92D20]">{result.excuseIndex}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full border border-[#14110F] bg-[#F4EEE4]">
            <div
              className="h-full bg-[#D92D20]"
              style={{ width: `${result.excuseIndex}%` }}
            />
          </div>
        </div>

        <div className="border-2 border-[#14110F] bg-white p-3">
          <div className="flex items-center justify-between font-mono-tabular text-[11px] font-bold text-[#5A534C]">
            <span>{result.hasScreenshot ? "CLEF PROOF MATCH" : "PROOF CREDIBILITY"}</span>
            <span className="text-[#127A4B]">{result.proofMatchPercent}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full border border-[#14110F] bg-[#F4EEE4]">
            <div
              className="h-full bg-[#127A4B]"
              style={{ width: `${result.proofMatchPercent}%` }}
            />
          </div>
        </div>

        <div className="border-2 border-[#14110F] bg-white p-3">
          <div className="font-mono-tabular text-[11px] font-bold text-[#5A534C]">
            EVIDENCE CLASSIFICATION
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 font-mono-tabular text-xs font-extrabold uppercase text-[#14110F]">
            <ShieldAlert className="h-4 w-4 text-[#FF4D00]" aria-hidden="true" />
            <span>{result.telemetry.evidenceType.replaceAll("_", " ")}</span>
          </div>
        </div>
      </div>

      {/* Tactical Next Step */}
      <div className="mt-4 border-2 border-[#FF4D00] bg-[#FFF0E8] p-3.5">
        <div className="font-mono-tabular text-[11px] font-extrabold uppercase tracking-wider text-[#FF4D00]">
          NEXT 15-MIN TACTICAL ORDER
        </div>
        <p className="mt-1 text-sm font-bold text-[#14110F]">{shownNextStep}</p>
      </div>

      {/* Footer Actions: Mayura Translate + Download Canvas Card */}
      <div className="mt-4 flex flex-col gap-3 border-t-2 border-[#14110F] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="mayura-lang-select" className="sr-only">
            Target translation language
          </label>
          <select
            id="mayura-lang-select"
            value={translateTarget}
            onChange={(e) => setTranslateTarget(e.target.value as SupportedLanguageCode)}
            className="border-2 border-[#14110F] bg-[#FBF8F3] px-2.5 py-1.5 text-xs font-bold text-[#14110F] focus:outline-none focus:ring-2 focus:ring-[#FF4D00]"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={translating}
            onClick={handleTranslateClick}
            className="docket-btn flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs font-bold text-[#14110F]"
          >
            {translating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Languages className="h-3.5 w-3.5 text-[#FF4D00]" aria-hidden="true" />
            )}
            <span>
              {canRunLive ? "Translate via Mayura" : "Add Key to Translate Live"}
            </span>
          </button>

          {translatedBlock && (
            <button
              type="button"
              onClick={() => setTranslatedBlock(null)}
              className="text-xs font-bold underline text-[#5A534C]"
            >
              Show Original
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const summary = formatShareVerdictText({
                ...result,
                roastHeadline: shownHeadline,
                roastText: shownText,
                tacticalNextStep: shownNextStep,
              });
              if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                void navigator.clipboard
                  .writeText(summary)
                  .then(() => {
                    setCopiedSummary(true);
                    window.setTimeout(() => setCopiedSummary(false), 2000);
                  })
                  .catch(() => {});
              }
            }}
            className="docket-btn flex items-center justify-center gap-1.5 bg-white px-3 py-2 text-xs font-extrabold text-[#14110F]"
          >
            {copiedSummary ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#127A4B]" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#FF4D00]" aria-hidden="true" />
                <span>Copy Summary</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => downloadVerdictCardPng(result)}
            className="docket-btn flex items-center justify-center gap-2 bg-[#14110F] px-4 py-2 text-xs font-extrabold text-[#FBF8F3]"
          >
            <Download className="h-3.5 w-3.5 text-[#FF4D00]" aria-hidden="true" />
            <span>Download Verdict Card (PNG)</span>
          </button>
        </div>
      </div>

      {translateError && (
        <p className="mt-2 text-xs font-bold text-[#D92D20]">{translateError}</p>
      )}
    </section>
  );
}
