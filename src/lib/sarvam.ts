import { SarvamAI, SarvamAIClient } from "sarvamai";
import type { AudioUploadInput, SarvamJudgeClient } from "./judge-engine";
import { redactSecrets } from "./security";
import type {
  CoachPersona,
  EvidenceType,
  JudgeDecisionTelemetry,
  VerdictStatus,
} from "./types";

const ALLOWED_EVIDENCE_TYPES = new Set<EvidenceType>([
  "code_or_artifact",
  "planning_only",
  "passive_consumption",
  "generic_bluff",
  "mixed_progress",
]);

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

/**
 * Normalizes calibrated SystemOne (`sarvam-prism` / `clef`) outputs into telemetry.
 */
export function buildTelemetryFromSystemOne(params: {
  model: "sarvam-prism" | "clef";
  hasScreenshot: boolean;
  answers: Record<string, SarvamAI.SystemOneAnswer>;
}): JudgeDecisionTelemetry {
  const excuseAns = params.answers.is_excuse;
  const excuseProbability =
    excuseAns && "noul" in excuseAns
      ? clamp(roundTo(excuseAns.noul, 3), 0, 1)
      : 0.5;

  const realWorkProbability = roundTo(1 - excuseProbability, 3);

  const evidenceAns = params.answers.evidence_type;
  const rawChoice =
    evidenceAns && "choice" in evidenceAns ? evidenceAns.choice : "mixed_progress";
  const evidenceType: EvidenceType = ALLOWED_EVIDENCE_TYPES.has(
    rawChoice as EvidenceType
  )
    ? (rawChoice as EvidenceType)
    : "mixed_progress";

  const severityAns = params.answers.excuse_severity;
  const rawSeverity = severityAns && "score" in severityAns ? severityAns.score : 2.5;
  // Scale spans 6 ordered levels (indices 0..5); normalize onto 0..10.
  const excuseSeverityScore = clamp(roundTo((rawSeverity / 5) * 10, 1), 0, 10);

  let proofMatchScore: number | null = null;
  if (params.hasScreenshot) {
    const proofAns = params.answers.proof_match;
    const rawProof = proofAns && "score" in proofAns ? proofAns.score : 2.0;
    // Proof match uses 5 ordered levels (indices 0..4); normalize onto 0..10.
    proofMatchScore = clamp(roundTo((rawProof / 4) * 10, 1), 0, 10);
  }

  const evidenceMultiplier =
    evidenceType === "code_or_artifact"
      ? 1.0
      : evidenceType === "mixed_progress"
        ? 0.72
        : 0.35;

  const proofCredibility =
    proofMatchScore !== null
      ? clamp(roundTo((proofMatchScore / 10) * 0.65 + realWorkProbability * 0.35, 3), 0, 1)
      : clamp(roundTo(realWorkProbability * evidenceMultiplier, 3), 0, 1);

  return {
    model: params.model,
    excuseProbability,
    realWorkProbability,
    proofCredibility,
    proofMatchScore,
    excuseSeverityScore,
    evidenceType,
  };
}

function buildFallbackRoast(params: {
  verdict: VerdictStatus;
  persona: CoachPersona;
  telemetry: JudgeDecisionTelemetry;
}): { roastHeadline: string; roastText: string; tacticalNextStep: string } {
  if (params.verdict === "BUSTED") {
    return {
      roastHeadline: `${params.persona.badgeText}: EXCUSES REJECTED!`,
      roastText: `${params.persona.name} here. That defense smells like pure stalling (${Math.round(params.telemetry.excuseProbability * 100)}% excuse probability). Put the phone down, close distraction tabs, and produce real verifiable output in the next 15 minutes.`,
      tacticalNextStep: "Open your main workspace file and complete one concrete deliverable right now.",
    };
  }
  return {
    roastHeadline: `${params.persona.badgeText}: PROOF ACCEPTED!`,
    roastText: `${params.persona.name} approves this sprint! Solid evidence grounded in real output. Take a 5-minute chai break, then lock in the next milestone.`,
    tacticalNextStep: "Commit your work and queue the next 25-minute sprint.",
  };
}

function extractRoastJson(
  rawContent: string,
  fallback: { roastHeadline: string; roastText: string; tacticalNextStep: string }
): { roastHeadline: string; roastText: string; tacticalNextStep: string } {
  const cleaned = rawContent
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    const headline =
      typeof parsed.roastHeadline === "string" && parsed.roastHeadline.trim().length > 0
        ? parsed.roastHeadline.trim().slice(0, 100)
        : fallback.roastHeadline;
    const text =
      typeof parsed.roastText === "string" && parsed.roastText.trim().length > 0
        ? parsed.roastText.trim().slice(0, 440)
        : fallback.roastText;
    const nextStep =
      typeof parsed.tacticalNextStep === "string" && parsed.tacticalNextStep.trim().length > 0
        ? parsed.tacticalNextStep.trim().slice(0, 180)
        : fallback.tacticalNextStep;

    return {
      roastHeadline: headline,
      roastText: text,
      tacticalNextStep: nextStep,
    };
  } catch {
    return fallback;
  }
}

export function sanitizeSarvamError(err: unknown, apiKey?: string): Error {
  const msg = err instanceof Error ? err.message : String(err);
  const redacted = redactSecrets(msg, apiKey);
  const statusCode =
    err && typeof err === "object" && "statusCode" in err
      ? (err as { statusCode?: number }).statusCode
      : undefined;

  const wrapped = new Error(redacted || "Sarvam AI request failed");
  if (typeof statusCode === "number") {
    (wrapped as Error & { statusCode?: number }).statusCode = statusCode;
  }
  return wrapped;
}

export function createSarvamJudgeClient(apiKey: string): SarvamJudgeClient {
  const sdk = new SarvamAIClient({ apiSubscriptionKey: apiKey });

  return {
    async transcribeAudio({ file }: { file: AudioUploadInput }) {
      try {
        const res = await sdk.speechToText.transcribe({
          file: {
            data: file.buffer,
            filename: file.filename,
            contentType: file.mimeType,
          },
          model: "saaras:v4",
          mode: "codemix",
          language_code: "unknown",
        });

        return {
          transcript: res.transcript?.trim() ?? "",
          languageCode: res.language_code ?? null,
        };
      } catch (err) {
        throw sanitizeSarvamError(err, apiKey);
      }
    },

    async evaluateDecision({ sprintGoal, defenseText, screenshotDataUri }) {
      const hasScreenshot = Boolean(screenshotDataUri);
      const model = hasScreenshot ? "clef" : "sarvam-prism";

      const stateText = [
        `STATED SPRINT GOAL: ${sprintGoal}`,
        `USER DEFENSE / REPORT: ${defenseText}`,
        hasScreenshot
          ? "SCREENSHOT ATTACHED: Inspect the attached image to verify whether it proves concrete progress on the stated sprint goal or shows distraction/unrelated content."
          : "NO SCREENSHOT PROVIDED: Judge strictly from the concrete deliverables vs stalling signals in the text.",
      ].join("\n\n");

      const questions: Record<string, SarvamAI.SystemOneQuestion> = {
        is_excuse: {
          type: "noul",
          instructions:
            "Is the user procrastinating, making an excuse, or citing fake busywork instead of genuine progress toward the stated sprint goal?",
          criteria: {
            true: "User offers excuses, vague preparation, tutorials, cleanup, tomorrow promises, or unverified/off-topic proof.",
            false: "User demonstrates concrete deliverables, finished code/tests/work, or real measurable advancement on the sprint goal.",
          },
        },
        evidence_type: {
          type: "choice",
          instructions: "Classify the primary kind of evidence submitted.",
          criteria: {
            code_or_artifact:
              "Concrete code change, build/test proof, finished document, design, or real artifact.",
            mixed_progress:
              "Partial tangible effort mixed with unverified gaps or unfinished execution.",
            planning_only:
              "Only planning, refactoring styles, organizing folders, or preparing without shipping.",
            passive_consumption:
              "Watching videos, browsing articles, scrolling, or passive reading.",
            generic_bluff:
              "Vague claim, joke, delay ('tomorrow'), distraction, or proof mismatch.",
          },
        },
        excuse_severity: {
          type: "score",
          instructions: "Score procrastination severity from lowest (verified work) to highest (complete bluff).",
          criteria: [
            "verified shipped deliverable",
            "solid real progress",
            "mixed half-baked effort",
            "mostly stalling / busywork",
            "clear excuse / avoidance",
            "blatant distraction or fake claim",
          ],
        },
      };

      if (hasScreenshot) {
        questions.proof_match = {
          type: "score",
          instructions:
            "Does the attached screenshot prove concrete work on the stated sprint goal?",
          criteria: [
            "shows entertainment, social media, or unrelated distraction",
            "blank, idle desktop, or irrelevant window",
            "passive docs, tutorials, or setup tab only",
            "partial editor/terminal work related to goal",
            "clear concrete artifact, code diff, passing test, or shipped deliverable matching goal",
          ],
        };
      }

      try {
        const res = await sdk.decisions.create(
          {
            model,
            state: stateText,
            questions,
          },
          hasScreenshot && screenshotDataUri
            ? { additionalBodyParameters: { images: [screenshotDataUri] } }
            : undefined
        );

        return buildTelemetryFromSystemOne({
          model,
          hasScreenshot,
          answers: res.answers,
        });
      } catch (err) {
        throw sanitizeSarvamError(err, apiKey);
      }
    },

    async generateRoastScript({
      sprintGoal,
      defenseText,
      telemetry,
      verdict,
      persona,
      targetLanguage,
      hasScreenshot,
    }) {
      const fallback = buildFallbackRoast({ verdict, persona, telemetry });

      const systemPrompt = [
        persona.systemTonePrompt,
        `Respond ONLY with valid JSON having exact keys: "roastHeadline" (max 10 uppercase words), "roastText" (2-3 punchy spoken sentences totaling max 400 characters so Bulbul TTS sounds crisp and theatrical), and "tacticalNextStep" (1 short imperative next step).`,
        `Write roastHeadline, roastText, and tacticalNextStep in ${targetLanguage.label} (${targetLanguage.code}). Use natural everyday Indian phrasing—for hi-IN you may use crisp natural Hinglish/Hindi.`,
        `Do not use markdown bullets, asterisks, or emojis inside roastText so TTS speaks cleanly.`,
      ].join("\n");

      const userPrompt = JSON.stringify({
        verdict,
        sprintGoal,
        userDefense: defenseText,
        hasScreenshot,
        prismSignals: {
          model: telemetry.model,
          excuseProbability: telemetry.excuseProbability,
          evidenceType: telemetry.evidenceType,
          proofMatchScoreOutOf10: telemetry.proofMatchScore,
        },
      });

      try {
        const res = await sdk.chat.completionsV2({
          model: "sarvam-105b",
          reasoning_effort: "low",
          max_tokens: 650,
          temperature: 0.75,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        });

        const content = res.choices[0]?.message?.content;
        if (!content) {
          return fallback;
        }
        return extractRoastJson(content, fallback);
      } catch (err) {
        if (err && typeof err === "object" && "statusCode" in err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 401 || status === 402 || status === 403) {
            throw sanitizeSarvamError(err, apiKey);
          }
        }
        return fallback;
      }
    },

    async synthesizeVerdictSpeech({ text, languageCode, voice }) {
      const clipped = text.trim().slice(0, 480);
      try {
        const res = await sdk.textToSpeech.convert({
          text: clipped,
          language_code: languageCode,
          model: voice.model,
          speaker: voice.speaker,
          pace: voice.pace,
          pitch: voice.pitch,
          output_audio_codec: "wav",
          enable_preprocessing: true,
          enable_cached_responses: true,
        });

        const firstAudio = res.audios?.[0];
        if (!firstAudio) {
          throw new Error("Sarvam Bulbul returned no audio stream.");
        }

        return {
          audioDataUri: `data:audio/wav;base64,${firstAudio}`,
          model: voice.model,
          speaker: voice.speaker,
        };
      } catch (err) {
        throw sanitizeSarvamError(err, apiKey);
      }
    },

    async translateVerdict({ text, sourceLanguageCode, targetLanguageCode }) {
      try {
        const res = await sdk.text.translate({
          input: text.slice(0, 950),
          source_language_code:
            (sourceLanguageCode as SarvamAI.TranslateSourceLanguage) || "auto",
          target_language_code: targetLanguageCode,
          model: "mayura:v1",
          mode: "modern-colloquial",
        });

        return {
          translatedText: res.translated_text,
          detectedSourceLanguage: res.source_language_code,
        };
      } catch (err) {
        throw sanitizeSarvamError(err, apiKey);
      }
    },
  };
}
