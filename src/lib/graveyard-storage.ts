import type { JudgeResult } from "./types";

const STORAGE_KEY = "kaamkar_court_docket_v1";
const MAX_ENTRIES = 12;

export function loadDocketHistory(): JudgeResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JudgeResult[]).slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

export function saveDocketEntry(entry: JudgeResult): JudgeResult[] {
  const existing = loadDocketHistory().filter((item) => item.id !== entry.id);
  // Store lightweight docket metadata without massive base64 audio payloads exceeding quota.
  const lightweight: JudgeResult = {
    ...entry,
    audioUrl: entry.creditsMode === "demo" ? entry.audioUrl : null,
  };
  const next = [lightweight, ...existing].slice(0, MAX_ENTRIES);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors gracefully.
    }
  }
  return next;
}

export function clearDocketHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors cleanly.
  }
}

export function calculateShippedStreak(entries: JudgeResult[]): number {
  let streak = 0;
  for (const entry of entries) {
    if (entry.verdict === "SHIPPED") {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}
