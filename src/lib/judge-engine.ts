import crypto from "node:crypto";
import type { SarvamAI } from "sarvamai";
import {
  getLanguageOption,
  getPersonaById,
  getPersonaVoiceConfig,
} from "./personas";
import type {
  CoachPersona,
  CoachPersonaId,
  JudgeDecisionTelemetry,
  JudgeResult,
  LanguageOption,
  PersonaVoiceConfig,
  SupportedLanguageCode,
  VerdictStatus,
} from "./types";

export interface AudioUploadInput {
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

export interface SarvamJudgeClient {
  transcribeAudio(params: {
    file: AudioUploadInput;
  }): Promise<{ transcript: string; languageCode: string | null }>;

  evaluateDecision(params: {
    sprintGoal: string;
    defenseText: string;
    screenshotDataUri?: string;
  }): Promise<JudgeDecisionTelemetry>;

  generateRoastScript(params: {
    sprintGoal: string;
    defenseText: string;
    telemetry: JudgeDecisionTelemetry;
    verdict: VerdictStatus;
    persona: CoachPersona;
    targetLanguage: LanguageOption;
    hasScreenshot: boolean;
  }): Promise<{
    roastHeadline: string;
    roastText: string;
    tacticalNextStep: string;
  }>;

  synthesizeVerdictSpeech(params: {
    text: string;
    languageCode: SupportedLanguageCode;
    voice: PersonaVoiceConfig;
  }): Promise<{
    audioDataUri: string;
    model: SarvamAI.TextToSpeechModel;
    speaker: string;
  }>;

  translateVerdict(params: {
    text: string;
    sourceLanguageCode?: string;
    targetLanguageCode: SupportedLanguageCode;
  }): Promise<{
    translatedText: string;
    detectedSourceLanguage: string;
  }>;
}

export interface RunJudgmentInput {
  sprintGoal: string;
  defenseText?: string;
  audioUpload?: AudioUploadInput;
  screenshotDataUri?: string;
  personaId: CoachPersonaId;
  languageCode: SupportedLanguageCode;
}

/**
 * Combines calibrated Sarvam Prism / Clef probabilities into an objective BUSTED vs SHIPPED ruling.
 * A screenshot whose visual proof match falls below 4.5/10 overrides optimistic spoken claims.
 */
export function decideVerdictFromTelemetry(
  telemetry: JudgeDecisionTelemetry,
  hasScreenshot: boolean
): VerdictStatus {
  if (hasScreenshot && telemetry.proofMatchScore !== null && telemetry.proofMatchScore < 4.5) {
    return "BUSTED";
  }

  if (
    telemetry.evidenceType === "generic_bluff" ||
    telemetry.evidenceType === "passive_consumption" ||
    telemetry.evidenceType === "planning_only"
  ) {
    if (telemetry.excuseProbability >= 0.4 || telemetry.proofCredibility < 0.55) {
      return "BUSTED";
    }
  }

  if (telemetry.excuseProbability >= 0.52 || telemetry.excuseSeverityScore >= 6.0) {
    return "BUSTED";
  }

  return "SHIPPED";
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function isAuthOrBillingError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = (err as { statusCode?: number }).statusCode;
  return status === 401 || status === 402 || status === 403;
}

export async function runJudgment(
  client: SarvamJudgeClient,
  input: RunJudgmentInput
): Promise<JudgeResult> {
  const sprintGoal = input.sprintGoal.trim();
  const typedDefense = input.defenseText?.trim() ?? "";

  let spokenTranscript = "";
  let detectedLanguage: string | null = null;

  if (input.audioUpload) {
    const stt = await client.transcribeAudio({ file: input.audioUpload });
    spokenTranscript = stt.transcript.trim();
    detectedLanguage = stt.languageCode;
  }

  const combinedDefense = [spokenTranscript, typedDefense]
    .filter((part) => part.length > 0)
    .join(spokenTranscript && typedDefense ? "\n\nTyped note: " : "")
    .trim();

  if (combinedDefense.length < 3) {
    throw new Error(
      "Could not detect an intelligible spoken or typed defense. Record again or type what you actually completed."
    );
  }

  const hasScreenshot = Boolean(input.screenshotDataUri);
  const telemetry = await client.evaluateDecision({
    sprintGoal,
    defenseText: combinedDefense,
    screenshotDataUri: input.screenshotDataUri,
  });

  const verdict = decideVerdictFromTelemetry(telemetry, hasScreenshot);
  const persona = getPersonaById(input.personaId);
  const targetLanguage = getLanguageOption(input.languageCode);
  const voice = getPersonaVoiceConfig(persona.id, targetLanguage.code);

  const script = await client.generateRoastScript({
    sprintGoal,
    defenseText: combinedDefense,
    telemetry,
    verdict,
    persona,
    targetLanguage,
    hasScreenshot,
  });

  let audioUrl: string | null = null;
  let speakerUsed: string = voice.speaker;
  let ttsModelUsed: SarvamAI.TextToSpeechModel = voice.model;

  try {
    const tts = await client.synthesizeVerdictSpeech({
      text: script.roastText,
      languageCode: targetLanguage.code,
      voice,
    });
    audioUrl = tts.audioDataUri;
    speakerUsed = tts.speaker;
    ttsModelUsed = tts.model;
  } catch (ttsErr) {
    if (isAuthOrBillingError(ttsErr)) {
      throw ttsErr;
    }
    audioUrl = null;
  }

  const excuseIndex = clampPercent(telemetry.excuseProbability * 100);
  const proofMatchPercent =
    telemetry.proofMatchScore !== null
      ? clampPercent((telemetry.proofMatchScore / 10) * 100)
      : clampPercent(telemetry.proofCredibility * 100);

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    sprintGoal,
    transcriptUsed: combinedDefense,
    detectedLanguage,
    hasScreenshot,
    personaId: persona.id,
    languageCode: targetLanguage.code,
    verdict,
    excuseIndex,
    proofMatchPercent,
    roastHeadline: script.roastHeadline,
    roastText: script.roastText,
    tacticalNextStep: script.tacticalNextStep,
    telemetry,
    audioUrl,
    speakerUsed,
    ttsModelUsed,
    creditsMode: "live",
  };
}

export async function translateCourtVerdict(
  client: SarvamJudgeClient,
  input: {
    roastHeadline: string;
    roastText: string;
    tacticalNextStep: string;
    sourceLanguageCode?: string;
    targetLanguageCode: SupportedLanguageCode;
  }
): Promise<{
  translatedHeadline: string;
  translatedRoastText: string;
  translatedNextStep: string;
  detectedSourceLanguage: string;
}> {
  const joined = `${input.roastHeadline}\n---\n${input.roastText}\n---\n${input.tacticalNextStep}`;
  const translated = await client.translateVerdict({
    text: joined,
    sourceLanguageCode: input.sourceLanguageCode,
    targetLanguageCode: input.targetLanguageCode,
  });

  const parts = translated.translatedText.split(/\n?---\n?/).map((p) => p.trim());
  if (parts.length >= 3) {
    return {
      translatedHeadline: parts[0] || input.roastHeadline,
      translatedRoastText: parts[1] || translated.translatedText,
      translatedNextStep: parts[2] || input.tacticalNextStep,
      detectedSourceLanguage: translated.detectedSourceLanguage,
    };
  }

  return {
    translatedHeadline: input.roastHeadline,
    translatedRoastText: translated.translatedText,
    translatedNextStep: input.tacticalNextStep,
    detectedSourceLanguage: translated.detectedSourceLanguage,
  };
}
