import type { DemoCase } from "./types";

export const DEMO_CASES: readonly DemoCase[] = [
  {
    id: "case_excuse_bluff",
    label: "Demo 01 · Caught Procrastinating",
    summary: "Hinglish tutorial-binge excuse caught red-handed by Sarvam Prism + Strict Amma.",
    badge: "91% EXCUSE",
    sprintGoal: "Build & deploy Stripe webhook signature verification + passing unit tests",
    defenseDraft:
      "Bhai honestly I first cleaned up my VS Code theme, watched two system-design videos so architecture solid rahe, and drafted three TODO comments. Actual code kal subah pakka kar dunga.",
    personaId: "strict_amma",
    languageCode: "hi-IN",
    result: {
      id: "demo-case-busted",
      createdAt: "2026-12-25T17:00:00.000Z",
      sprintGoal: "Build & deploy Stripe webhook signature verification + passing unit tests",
      transcriptUsed:
        "Bhai honestly I first cleaned up my VS Code theme, watched two system-design videos so architecture solid rahe, and drafted three TODO comments. Actual code kal subah pakka kar dunga.",
      detectedLanguage: "hi-IN",
      hasScreenshot: false,
      personaId: "strict_amma",
      languageCode: "hi-IN",
      verdict: "BUSTED",
      excuseIndex: 91,
      proofMatchPercent: 12,
      roastHeadline: "THEME BADALNE SE WEBHOOK NAHI CHALTA, BETA!",
      roastText:
        "Arre wah! VS Code ka rang badal diya aur do YouTube video dekh liye, aur kehte ho kaam ho gaya? Kal subah ki chai tab milegi jab webhook verify aur test green honge. Phone rakho aur 15 minute mein ek working handler likh ke dikhao!",
      tacticalNextStep:
        "Close every video tab right now. Create webhook route handler + 1 signature-check unit test in the next 15 minutes.",
      telemetry: {
        model: "sarvam-prism",
        excuseProbability: 0.914,
        realWorkProbability: 0.086,
        proofCredibility: 0.12,
        proofMatchScore: null,
        excuseSeverityScore: 8.6,
        evidenceType: "passive_consumption",
      },
      audioUrl: "/demo/excuse-roast.wav",
      speakerUsed: "roopa_hi_recovery",
      ttsModelUsed: "bulbul:v4-flash",
      creditsMode: "demo",
    },
  },
  {
    id: "case_shipped_receipts",
    label: "Demo 02 · Verified Shipped Receipts",
    summary: "Real diff + green Vitest run cleared by Clef + Founder Bhaiya.",
    badge: "95% PROOF",
    sprintGoal: "Harden API routes with Zod validation, secret redaction & green Vitest suite",
    defenseDraft:
      "Implemented Zod payload bounds on judge/translate endpoints, added secret masking for sk_ keys, and verified all 18 Vitest assertions + next build green.",
    personaId: "founder_bhai",
    languageCode: "en-IN",
    result: {
      id: "demo-case-shipped",
      createdAt: "2026-12-25T17:15:00.000Z",
      sprintGoal: "Harden API routes with Zod validation, secret redaction & green Vitest suite",
      transcriptUsed:
        "Implemented Zod payload bounds on judge/translate endpoints, added secret masking for sk_ keys, and verified all 18 Vitest assertions + next build green.",
      detectedLanguage: "en-IN",
      hasScreenshot: true,
      personaId: "founder_bhai",
      languageCode: "en-IN",
      verdict: "SHIPPED",
      excuseIndex: 8,
      proofMatchPercent: 95,
      roastHeadline: "SOLID EXECUTION — SHIPPED WITH CLEAN RECEIPTS!",
      roastText:
        "Now that is founder energy! Zero fluff, real route hardening, secret masking in place, and green test assertions backing your claim. Take a five-minute chai break, then push the live deploy URL.",
      tacticalNextStep:
        "Tag release commit, verify live deployment smoke test, and queue the next 25-minute sprint.",
      telemetry: {
        model: "clef",
        excuseProbability: 0.082,
        realWorkProbability: 0.918,
        proofCredibility: 0.95,
        proofMatchScore: 9.5,
        excuseSeverityScore: 0.9,
        evidenceType: "code_or_artifact",
      },
      audioUrl: "/demo/shipped-praise.wav",
      speakerUsed: "ashwin_en_sports_energetic",
      ttsModelUsed: "bulbul:v4-flash",
      creditsMode: "demo",
    },
  },
];
