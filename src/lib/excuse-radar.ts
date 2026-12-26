import type { JudgeResult } from "./types";

export type ExcuseSignalCode =
  | "DELAY_PROMISE"
  | "PASSIVE_MEDIA"
  | "VANITY_BUSYWORK"
  | "HEDGE_FILLER"
  | "CONCRETE_PROOF";

export interface ExcuseSignal {
  code: ExcuseSignalCode;
  label: string;
  polarity: "risk" | "proof";
}

export interface ExcuseRadarResult {
  riskScore: number;
  riskLevel: "LOW" | "WATCH" | "HIGH";
  signals: ExcuseSignal[];
}

interface RadarRule {
  code: ExcuseSignalCode;
  label: string;
  polarity: "risk" | "proof";
  weight: number;
  keywords: readonly string[];
}

const RADAR_RULES: readonly RadarRule[] = [
  {
    code: "PASSIVE_MEDIA",
    label: "PASSIVE MEDIA",
    polarity: "risk",
    weight: 30,
    keywords: [
      "youtube",
      "video",
      "videos",
      "tutorial",
      "tutorials",
      "podcast",
      "reels",
      "scrolled",
      "scroll",
      "twitter",
      "reddit",
      "course",
      "reading docs",
    ],
  },
  {
    code: "DELAY_PROMISE",
    label: "DELAY TRAP",
    polarity: "risk",
    weight: 28,
    keywords: [
      "kal",
      "tomorrow",
      "later",
      "subah",
      "tonight",
      "evening",
      "baad mein",
      "next week",
      "pakka",
    ],
  },
  {
    code: "VANITY_BUSYWORK",
    label: "BUSYWORK",
    polarity: "risk",
    weight: 26,
    keywords: [
      "theme",
      "color",
      "colors",
      "font",
      "folder",
      "folders",
      "reorganized",
      "renamed",
      "prettier",
      "cleanup",
      "cleaned",
      "notion",
      "setup",
    ],
  },
  {
    code: "HEDGE_FILLER",
    label: "VAGUE HEDGE",
    polarity: "risk",
    weight: 14,
    keywords: ["honestly", "basically", "almost", "trying", "planning", "thinking", "socha"],
  },
  {
    code: "CONCRETE_PROOF",
    label: "CONCRETE PROOF",
    polarity: "proof",
    weight: -26,
    keywords: [
      "commit",
      "committed",
      "vitest",
      "pytest",
      "jest",
      "passed",
      "green",
      "deployed",
      "deploy",
      "merged",
      "endpoint",
      "unit test",
      "unit tests",
      "screenshot",
      "fixed",
      "implemented",
      "completed",
      "shipped",
    ],
  },
];

function containsKeyword(haystack: string, keyword: string): boolean {
  if (keyword.includes(" ")) {
    return haystack.includes(keyword);
  }
  let idx = haystack.indexOf(keyword);
  while (idx !== -1) {
    const before = idx === 0 ? " " : haystack[idx - 1];
    const after = idx + keyword.length >= haystack.length ? " " : haystack[idx + keyword.length];
    const isBeforeWord = /[a-z0-9]/.test(before);
    const isAfterWord = /[a-z0-9]/.test(after);
    if (!isBeforeWord && !isAfterWord) {
      return true;
    }
    idx = haystack.indexOf(keyword, idx + 1);
  }
  return false;
}

/**
 * Performs an instant 0-credit deterministic pre-screen on bilingual/Hinglish sprint pleas
 * to surface procrastination triggers before submitting to Sarvam Prism/Clef.
 */
export function analyzeExcuseRadar(rawText: string): ExcuseRadarResult {
  const capped = rawText.slice(0, 2000).trim().toLowerCase();
  if (!capped) {
    return { riskScore: 0, riskLevel: "LOW", signals: [] };
  }

  let score = 20;
  const signals: ExcuseSignal[] = [];

  for (const rule of RADAR_RULES) {
    const matches = rule.keywords.filter((kw) => containsKeyword(capped, kw));
    if (matches.length === 0) continue;

    signals.push({
      code: rule.code,
      label: rule.label,
      polarity: rule.polarity,
    });

    if (rule.polarity === "risk") {
      score += rule.weight + Math.min(10, (matches.length - 1) * 4);
    } else {
      score += rule.weight - Math.min(14, (matches.length - 1) * 5);
    }
  }

  const riskScore = Math.max(0, Math.min(100, Math.round(score)));
  const riskLevel = riskScore >= 65 ? "HIGH" : riskScore >= 38 ? "WATCH" : "LOW";

  return {
    riskScore,
    riskLevel,
    signals: signals.slice(0, 4),
  };
}

function scrubTokensBrowserSafe(text: string): string {
  return text
    .replace(/\bsk_[A-Za-z0-9_-]{4,}\b/g, "[REDACTED_KEY]")
    .replace(/\bBearer\s+[A-Za-z0-9._-]{8,}\b/gi, "Bearer [REDACTED]");
}

/**
 * Builds a concise plain-text verdict summary safe to copy for WhatsApp, Discord, or X.
 */
export function formatShareVerdictText(result: JudgeResult): string {
  const lines = [
    `KAAMKAR VERDICT: ${result.verdict}`,
    `Goal: ${scrubTokensBrowserSafe(result.sprintGoal)}`,
    `Excuse Index: ${result.excuseIndex}% | Proof Match: ${result.proofMatchPercent}% (${result.telemetry.evidenceType})`,
    `"${scrubTokensBrowserSafe(result.roastText)}"`,
    `Next Step: ${scrubTokensBrowserSafe(result.tacticalNextStep)}`,
  ];
  return lines.join("\n");
}
