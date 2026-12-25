"use client";

import { useEffect, useState } from "react";
import { CourtHeader } from "./CourtHeader";
import { DemoShowcaseBar } from "./DemoShowcaseBar";
import { ExcuseGraveyard } from "./ExcuseGraveyard";
import { KeyVaultModal } from "./KeyVaultModal";
import { ProofTribunal } from "./ProofTribunal";
import { SprintReactor } from "./SprintReactor";
import { VerdictStage } from "./VerdictStage";
import { playGavelBell } from "@/lib/audio-utils";
import {
  calculateShippedStreak,
  clearDocketHistory,
  loadDocketHistory,
  saveDocketEntry,
} from "@/lib/graveyard-storage";
import type {
  CoachPersonaId,
  DemoCase,
  JudgeResult,
  SupportedLanguageCode,
} from "@/lib/types";

const SESSION_KEY_NAME = "kaamkar_session_sarvam_key";

export function KaamKarWorkbench() {
  const [sprintGoal, setSprintGoal] = useState(
    "Build & deploy Stripe webhook signature verification + passing unit tests"
  );
  const [defenseText, setDefenseText] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [screenshotDataUri, setScreenshotDataUri] = useState<string | null>(null);
  const [personaId, setPersonaId] = useState<CoachPersonaId>("strict_amma");
  const [languageCode, setLanguageCode] = useState<SupportedLanguageCode>("hi-IN");

  // Sprint timer
  const [durationSeconds, setDurationSeconds] = useState(15);
  const [remainingSeconds, setRemainingSeconds] = useState(15);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);

  // Verdict & history
  const [activeResult, setActiveResult] = useState<JudgeResult | null>(null);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [docketEntries, setDocketEntries] = useState<JudgeResult[]>([]);

  // Security & key vault state
  const [serverKeyAvailable, setServerKeyAvailable] = useState(false);
  const [byokKey, setByokKey] = useState("");
  const [vaultOpen, setVaultOpen] = useState(false);

  // Request lifecycle
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setDocketEntries(loadDocketHistory());
    try {
      const savedKey = window.sessionStorage.getItem(SESSION_KEY_NAME) ?? "";
      if (savedKey) setByokKey(savedKey);
    } catch {
      // Ignore restricted storage contexts.
    }

    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { serverKeyAvailable?: boolean } | null) => {
        if (data && typeof data.serverKeyAvailable === "boolean") {
          setServerKeyAvailable(data.serverKeyAvailable);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerExpired(true);
          playGavelBell();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const canRunLive = serverKeyAvailable || byokKey.trim().length >= 12;
  const streakCount = calculateShippedStreak(docketEntries);

  function handleSelectDuration(seconds: number) {
    setTimerRunning(false);
    setTimerExpired(false);
    setDurationSeconds(seconds);
    setRemainingSeconds(seconds);
  }

  function handleResetTimer() {
    setTimerRunning(false);
    setTimerExpired(false);
    setRemainingSeconds(durationSeconds);
  }

  function handleEndAndPleadNow() {
    setTimerRunning(false);
    setTimerExpired(false);
    const textarea = document.getElementById("defense-textarea");
    textarea?.focus();
    textarea?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function handleSelectDemo(demo: DemoCase) {
    setErrorMessage(null);
    setTimerRunning(false);
    setTimerExpired(false);
    setSprintGoal(demo.sprintGoal);
    setDefenseText(demo.defenseDraft);
    setPersonaId(demo.personaId);
    setLanguageCode(demo.languageCode);
    setAudioBlob(null);
    setScreenshotDataUri(null);
    setActiveDemoId(demo.id);

    const clonedResult: JudgeResult = {
      ...demo.result,
      createdAt: new Date().toISOString(),
    };
    setActiveResult(clonedResult);
    setDocketEntries(saveDocketEntry(clonedResult));
  }

  function handleSaveKey(newKey: string) {
    setByokKey(newKey);
    try {
      window.sessionStorage.setItem(SESSION_KEY_NAME, newKey);
    } catch {
      // Ignore sessionStorage restrictions.
    }
  }

  function handleClearKey() {
    setByokKey("");
    try {
      window.sessionStorage.removeItem(SESSION_KEY_NAME);
    } catch {
      // Ignore sessionStorage restrictions.
    }
  }

  async function handleSubmitPlea() {
    setErrorMessage(null);
    if (sprintGoal.trim().length < 3) {
      setErrorMessage("Enter a sprint goal (at least 3 characters) before submitting.");
      return;
    }
    if (!audioBlob && defenseText.trim().length < 3) {
      setErrorMessage("Record a voice plea or write at least 3 characters explaining your progress.");
      return;
    }

    setSubmitting(true);
    setActiveDemoId(null);

    try {
      const headers: Record<string, string> = {};
      if (byokKey.trim()) {
        headers["x-sarvam-api-key"] = byokKey.trim();
      }

      let response: Response;
      if (audioBlob) {
        const form = new FormData();
        form.append("sprintGoal", sprintGoal.trim());
        if (defenseText.trim()) form.append("defenseText", defenseText.trim());
        form.append("personaId", personaId);
        form.append("languageCode", languageCode);
        if (screenshotDataUri) form.append("screenshotDataUri", screenshotDataUri);
        form.append("audio", audioBlob, "defense.webm");

        response = await fetch("/api/judge", {
          method: "POST",
          headers,
          body: form,
        });
      } else {
        headers["content-type"] = "application/json";
        response = await fetch("/api/judge", {
          method: "POST",
          headers,
          body: JSON.stringify({
            sprintGoal: sprintGoal.trim(),
            defenseText: defenseText.trim(),
            personaId,
            languageCode,
            screenshotDataUri: screenshotDataUri ?? undefined,
          }),
        });
      }

      const payload = (await response.json()) as JudgeResult & { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          setVaultOpen(true);
        }
        throw new Error(payload.error || "Could not judge plea.");
      }

      setActiveResult(payload);
      setDocketEntries(saveDocketEntry(payload));
      setTimerRunning(false);
      setTimerExpired(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unexpected courtroom evaluation error."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTranslateVerdict(targetLanguageCode: SupportedLanguageCode) {
    if (!activeResult) return null;
    const headers: Record<string, string> = {
      "content-type": "application/json",
    };
    if (byokKey.trim()) {
      headers["x-sarvam-api-key"] = byokKey.trim();
    }

    const res = await fetch("/api/translate", {
      method: "POST",
      headers,
      body: JSON.stringify({
        roastHeadline: activeResult.roastHeadline,
        roastText: activeResult.roastText,
        tacticalNextStep: activeResult.tacticalNextStep,
        sourceLanguageCode: activeResult.languageCode,
        targetLanguageCode,
      }),
    });

    const payload = (await res.json()) as {
      translatedHeadline: string;
      translatedRoastText: string;
      translatedNextStep: string;
      error?: string;
    };

    if (!res.ok) {
      throw new Error(payload.error || "Translation failed.");
    }
    return payload;
  }

  return (
    <div className="min-h-screen pb-12">
      <CourtHeader
        streakCount={streakCount}
        serverKeyAvailable={serverKeyAvailable}
        hasByokKey={byokKey.trim().length >= 12}
        onOpenKeyVault={() => setVaultOpen(true)}
      />

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-6 sm:px-6">
        <DemoShowcaseBar activeDemoId={activeDemoId} onSelectDemo={handleSelectDemo} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SprintReactor
              sprintGoal={sprintGoal}
              onSprintGoalChange={setSprintGoal}
              durationSeconds={durationSeconds}
              remainingSeconds={remainingSeconds}
              timerRunning={timerRunning}
              timerExpired={timerExpired}
              onSelectDuration={handleSelectDuration}
              onToggleTimer={() => {
                setTimerExpired(false);
                setTimerRunning((prev) => !prev);
              }}
              onResetTimer={handleResetTimer}
              onEndAndPleadNow={handleEndAndPleadNow}
              personaId={personaId}
              onPersonaChange={setPersonaId}
              languageCode={languageCode}
              onLanguageChange={setLanguageCode}
            />
          </div>

          <div className="flex flex-col gap-6 lg:col-span-7">
            <ProofTribunal
              defenseText={defenseText}
              onDefenseTextChange={setDefenseText}
              audioBlob={audioBlob}
              onAudioBlobChange={setAudioBlob}
              screenshotDataUri={screenshotDataUri}
              onScreenshotChange={setScreenshotDataUri}
              submitting={submitting}
              canRunLive={canRunLive}
              errorMessage={errorMessage}
              onSubmitPlea={() => void handleSubmitPlea()}
              onOpenKeyVault={() => setVaultOpen(true)}
            />

            <VerdictStage
              result={activeResult}
              canRunLive={canRunLive}
              onTranslateVerdict={handleTranslateVerdict}
              onOpenKeyVault={() => setVaultOpen(true)}
            />
          </div>
        </div>

        <ExcuseGraveyard
          entries={docketEntries}
          activeId={activeResult?.id ?? null}
          onSelectEntry={(entry) => {
            setActiveResult(entry);
            setActiveDemoId(null);
          }}
          onClearHistory={() => {
            clearDocketHistory();
            setDocketEntries([]);
          }}
        />
      </main>

      <KeyVaultModal
        open={vaultOpen}
        serverKeyAvailable={serverKeyAvailable}
        currentByokKey={byokKey}
        onSaveKey={handleSaveKey}
        onClearKey={handleClearKey}
        onClose={() => setVaultOpen(false)}
      />
    </div>
  );
}
