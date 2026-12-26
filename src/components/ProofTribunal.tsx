"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ClipboardPaste,
  FileWarning,
  Gavel,
  Loader2,
  Mic,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import { readAndCompressScreenshot } from "@/lib/audio-utils";
import { analyzeExcuseRadar } from "@/lib/excuse-radar";

interface ProofTribunalProps {
  defenseText: string;
  onDefenseTextChange: (text: string) => void;
  audioBlob: Blob | null;
  onAudioBlobChange: (blob: Blob | null) => void;
  screenshotDataUri: string | null;
  onScreenshotChange: (uri: string | null) => void;
  submitting: boolean;
  canRunLive: boolean;
  errorMessage: string | null;
  onSubmitPlea: () => void;
  onOpenKeyVault: () => void;
}

export function ProofTribunal({
  defenseText,
  onDefenseTextChange,
  audioBlob,
  onAudioBlobChange,
  screenshotDataUri,
  onScreenshotChange,
  submitting,
  canRunLive,
  errorMessage,
  onSubmitPlea,
  onOpenKeyVault,
}: ProofTribunalProps) {
  const [recording, setRecording] = useState(false);
  const [micSeconds, setMicSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const [bars, setBars] = useState<number[]>(() => Array(16).fill(18));

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      setMicSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current) void audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  async function startRecording() {
    setMicError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicError("Microphone capture unavailable in this browser. Type your plea below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type: finalType });
        if (blob.size > 0) onAudioBlobChange(blob);
        stream.getTracks().forEach((t) => t.stop());
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        setBars(Array(16).fill(18));
        if (audioCtxRef.current) {
          void audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
        }
      };

      // Live WebAudio visualizer meter
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(data);
          const nextBars = Array.from({ length: 16 }, (_, idx) => {
            const val = data[idx] ?? 0;
            return Math.max(16, Math.min(100, Math.round((val / 255) * 100)));
          });
          setBars(nextBars);
          animFrameRef.current = requestAnimationFrame(tick);
        };
        tick();
      }

      recorderRef.current = recorder;
      setMicSeconds(0);
      setRecording(true);
      recorder.start();
    } catch {
      setMicError("Microphone permission denied or no mic connected. Type your plea below.");
    }
  }

  function stopRecording() {
    setRecording(false);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  async function handleImageFile(file: File | undefined | null) {
    if (!file) return;
    setScreenshotError(null);
    try {
      const compressed = await readAndCompressScreenshot(file);
      onScreenshotChange(compressed);
    } catch (err) {
      setScreenshotError(err instanceof Error ? err.message : "Could not attach image.");
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        void handleImageFile(item.getAsFile());
        break;
      }
    }
  }

  return (
    <section
      onPaste={handlePaste}
      className="docket-card p-5"
      aria-label="Evidence and voice tribunal"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#14110F] pb-2.5">
        <div className="flex items-center gap-2">
          <Gavel className="h-4 w-4 text-[#FF4D00]" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold tracking-tight">
            03 · PLEAD YOUR CASE TO THE COURT
          </h2>
        </div>
        <span className="font-mono-tabular text-[11px] font-bold uppercase text-[#5A534C]">
          SAARAS v4 + {screenshotDataUri ? "CLEF VISION" : "SARVAM PRISM"}
        </span>
      </div>

      {/* Voice Recorder Box */}
      <div className="border-2 border-[#14110F] bg-[#FBF8F3] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#14110F]">
              Speak in Hinglish, Hindi, Tamil, Telugu, or English
            </p>
            <p className="text-xs text-[#5A534C]">
              Saaras v4 transcribes codemix excuses verbatim — fillers included.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {recording ? (
              <button
                type="button"
                onClick={stopRecording}
                className="docket-btn flex items-center gap-2 bg-[#D92D20] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span className="font-mono-tabular">Stop ({micSeconds}s)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                className="docket-btn flex items-center gap-2 bg-[#14110F] px-3.5 py-2 text-xs font-bold text-[#FBF8F3]"
              >
                <Mic className="h-3.5 w-3.5 text-[#FF4D00]" aria-hidden="true" />
                <span>{audioBlob ? "Re-Record Voice" : "Record Voice Plea"}</span>
              </button>
            )}

            {audioBlob && !recording && (
              <button
                type="button"
                onClick={() => onAudioBlobChange(null)}
                aria-label="Discard recorded audio"
                className="border-2 border-[#14110F] bg-white p-2 text-[#D92D20] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Live frequency meter or ready indicator */}
        <div className="mt-3 flex h-8 items-end gap-1 border border-[#14110F]/20 bg-white px-2.5 py-1.5">
          {bars.map((height, idx) => (
            <div
              key={idx}
              className={`flex-1 transition-all duration-75 ${
                recording
                  ? "bg-[#D92D20]"
                  : audioBlob
                    ? "bg-[#127A4B]"
                    : "bg-[#14110F]/20"
              }`}
              style={{ height: `${recording ? height : audioBlob ? 45 + ((idx * 17) % 45) : 18}%` }}
            />
          ))}
          <span className="ml-2 shrink-0 font-mono-tabular text-[11px] font-bold text-[#5A534C]">
            {recording
              ? "LIVE MIC"
              : audioBlob
                ? `${Math.max(1, Math.round(audioBlob.size / 1024))} KB READY`
                : "IDLE"}
          </span>
        </div>
        {micError && <p className="mt-2 text-xs font-semibold text-[#B45309]">{micError}</p>}
      </div>

      {/* Written / Quick-fill Defense */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="defense-textarea"
            className="text-xs font-bold uppercase tracking-wider text-[#5A534C]"
          >
            What did you actually get done? (Text or Voice Notes)
          </label>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() =>
                onDefenseTextChange(
                  "Bhai honestly I reorganized my desktop folders, watched 2 tutorial videos on system design, and chose a cleaner dark font. Code kal subah pakka."
                )
              }
              className="border border-[#14110F] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#D92D20] hover:bg-[#fee2e2]"
            >
              Fill Sample Bluff
            </button>
            <button
              type="button"
              onClick={() =>
                onDefenseTextChange(
                  "Completed POST /api/webhook signature check, added 3 edge-case unit tests, ran npm run test (all green) and committed hash a9f31d2."
                )
              }
              className="border border-[#14110F] bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-bold text-[#127A4B] hover:bg-[#d1fae5]"
            >
              Fill Legit Proof
            </button>
          </div>
        </div>
        <textarea
          id="defense-textarea"
          rows={3}
          maxLength={2000}
          value={defenseText}
          onChange={(e) => onDefenseTextChange(e.target.value)}
          placeholder="Speak above OR write what you completed in Hindi, Hinglish, Tamil, or English... (Pro tip: try pasting a real screenshot vs an excuse!)"
          className="mt-1.5 w-full resize-y border-2 border-[#14110F] bg-[#FBF8F3] px-3 py-2.5 text-sm font-medium text-[#14110F] placeholder:text-[#5A534C]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D00]"
        />

        {defenseText.trim().length > 0 && (() => {
          const radar = analyzeExcuseRadar(defenseText);
          const badgeClasses =
            radar.riskLevel === "HIGH"
              ? "bg-[#FEF2F2] text-[#D92D20]"
              : radar.riskLevel === "WATCH"
                ? "bg-[#FFFBEB] text-[#B45309]"
                : "bg-[#ECFDF3] text-[#127A4B]";

          return (
            <div
              aria-label="Local excuse radar"
              className="mt-2 flex flex-wrap items-center justify-between gap-2 border border-[#14110F] bg-[#F4EEE4] px-2.5 py-1.5"
            >
              <span
                className={`border border-[#14110F] px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold ${badgeClasses}`}
              >
                EXCUSE RADAR · {radar.riskScore}% ({radar.riskLevel})
              </span>

              <div className="flex flex-wrap gap-1.5">
                {radar.signals.length === 0 ? (
                  <span className="font-mono-tabular text-[10px] font-semibold text-[#5A534C]">
                    No procrastination triggers detected yet
                  </span>
                ) : (
                  radar.signals.map((sig) => (
                    <span
                      key={sig.code}
                      className={`border border-[#14110F] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold ${
                        sig.polarity === "proof"
                          ? "bg-[#ECFDF3] text-[#127A4B]"
                          : "bg-white text-[#D92D20]"
                      }`}
                    >
                      {sig.label}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Screenshot Proof Dropzone -> Sarvam Clef Vision */}
      <div className="mt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5A534C]">
            Visual Proof Screenshot (Optional · Activates Sarvam Clef Vision)
          </span>
          {screenshotDataUri && (
            <span className="flex items-center gap-1 font-mono-tabular text-[11px] font-bold text-[#127A4B]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              CLEF ARMED
            </span>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            void handleImageFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {screenshotDataUri ? (
          <div className="mt-2 flex items-center justify-between gap-3 border-2 border-[#14110F] bg-[#FBF8F3] p-2.5">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={screenshotDataUri}
                alt="Submitted sprint proof screenshot"
                className="h-14 w-20 border border-[#14110F] object-cover"
              />
              <div>
                <p className="text-xs font-bold text-[#14110F]">Screenshot Exhibit Attached</p>
                <p className="text-[11px] text-[#5A534C]">
                  Clef will check if this image proves real progress on your goal.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onScreenshotChange(null)}
              className="docket-btn bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-bold text-[#D92D20]"
            >
              Remove
            </button>
          </div>
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleImageFile(e.dataTransfer.files?.[0]);
            }}
            className="mt-2 flex flex-wrap items-center justify-between gap-2 border-2 border-dashed border-[#14110F] bg-[#FBF8F3] px-3.5 py-3"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-[#5A534C]">
              <Camera className="h-4 w-4 text-[#14110F]" aria-hidden="true" />
              <span>
                Drop screenshot or press{" "}
                <kbd className="border border-[#14110F] bg-white px-1 py-0.5 font-mono-tabular text-[10px] font-bold text-[#14110F]">
                  Ctrl+V
                </kbd>{" "}
                anywhere in this panel
              </span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="docket-btn flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs font-bold text-[#14110F]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Exhibit</span>
            </button>
          </div>
        )}
        {screenshotError && (
          <p className="mt-1.5 text-xs font-bold text-[#D92D20]">{screenshotError}</p>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 border-2 border-[#14110F] bg-[#FEF2F2] p-3 text-xs font-bold text-[#D92D20]"
        >
          <FileWarning className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Submit CTA */}
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {!canRunLive ? (
          <button
            type="button"
            onClick={onOpenKeyVault}
            className="docket-btn flex w-full items-center justify-center gap-2 bg-[#FFF0E8] px-4 py-3 text-sm font-extrabold text-[#14110F]"
          >
            <ClipboardPaste className="h-4 w-4 text-[#FF4D00]" aria-hidden="true" />
            <span>Add Sarvam sk_ Key in Vault to Judge Live (or Use Top Demo Mode Free)</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={onSubmitPlea}
            className="docket-btn flex w-full items-center justify-center gap-2 bg-[#FF4D00] px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-white"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Cross-Examining with Sarvam AI…</span>
              </>
            ) : (
              <>
                <Gavel className="h-4 w-4" aria-hidden="true" />
                <span>
                  Judge Excuse vs Proof ({screenshotDataUri ? "Clef + 105B + Bulbul" : "Prism + 105B + Bulbul"})
                </span>
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
