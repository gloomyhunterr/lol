import type { SarvamAI } from "sarvamai";

export type SupportedLanguageCode =
  | "hi-IN"
  | "en-IN"
  | "ta-IN"
  | "te-IN"
  | "kn-IN"
  | "bn-IN"
  | "mr-IN"
  | "gu-IN";

export type CoachPersonaId =
  | "strict_amma"
  | "founder_bhai"
  | "drill_officer"
  | "hype_dost";

export type VerdictStatus = "SHIPPED" | "BUSTED";

export type EvidenceType =
  | "code_or_artifact"
  | "planning_only"
  | "passive_consumption"
  | "generic_bluff"
  | "mixed_progress";

export interface LanguageOption {
  code: SupportedLanguageCode;
  label: string;
  nativeLabel: string;
  shortTag: string;
}

export interface PersonaVoiceConfig {
  model: SarvamAI.TextToSpeechModel;
  speaker: SarvamAI.TextToSpeechSpeaker;
  pace: number;
  pitch: number;
}

export interface CoachPersona {
  id: CoachPersonaId;
  name: string;
  title: string;
  tagline: string;
  accentColor: string;
  badgeText: string;
  systemTonePrompt: string;
  voicesByLanguage: Record<SupportedLanguageCode, PersonaVoiceConfig>;
}

export interface JudgeDecisionTelemetry {
  model: "sarvam-prism" | "clef";
  excuseProbability: number;
  realWorkProbability: number;
  proofCredibility: number;
  proofMatchScore: number | null;
  excuseSeverityScore: number;
  evidenceType: EvidenceType;
}

export interface JudgeResult {
  id: string;
  createdAt: string;
  sprintGoal: string;
  transcriptUsed: string;
  detectedLanguage: string | null;
  hasScreenshot: boolean;
  personaId: CoachPersonaId;
  languageCode: SupportedLanguageCode;
  verdict: VerdictStatus;
  excuseIndex: number;
  proofMatchPercent: number;
  roastHeadline: string;
  roastText: string;
  tacticalNextStep: string;
  telemetry: JudgeDecisionTelemetry;
  audioUrl: string | null;
  speakerUsed: string;
  ttsModelUsed: SarvamAI.TextToSpeechModel;
  creditsMode: "live" | "demo";
}

export interface DemoCase {
  id: string;
  label: string;
  summary: string;
  badge: string;
  defenseDraft: string;
  sprintGoal: string;
  personaId: CoachPersonaId;
  languageCode: SupportedLanguageCode;
  result: JudgeResult;
}
