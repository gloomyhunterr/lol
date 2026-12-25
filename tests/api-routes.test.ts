import { describe, expect, it, vi } from "vitest";
import { handleHealth, handleJudge, handleTranslate } from "@/lib/route-handlers";
import { SlidingWindowRateLimiter } from "@/lib/rate-limit";
import type { SarvamJudgeClient } from "@/lib/judge-engine";

function makeFakeClient(overrides: Partial<SarvamJudgeClient> = {}): SarvamJudgeClient {
  return {
    transcribeAudio: vi.fn().mockResolvedValue({
      transcript: "I only watched architecture videos and scrolled Twitter",
      languageCode: "en-IN",
    }),
    evaluateDecision: vi.fn().mockResolvedValue({
      model: "sarvam-prism",
      excuseProbability: 0.85,
      realWorkProbability: 0.15,
      proofCredibility: 0.18,
      proofMatchScore: null,
      excuseSeverityScore: 8.2,
      evidenceType: "passive_consumption",
    }),
    generateRoastScript: vi.fn().mockResolvedValue({
      roastHeadline: "VIDEOS ARE NOT COMMITS!",
      roastText: "Put down the playlist and write the handler now.",
      tacticalNextStep: "Create route handler in 15 mins.",
    }),
    synthesizeVerdictSpeech: vi.fn().mockResolvedValue({
      audioDataUri: "data:audio/wav;base64,UklGRiQ=",
      model: "bulbul:v4-flash",
      speaker: "ashwin_en_sports_energetic",
    }),
    translateVerdict: vi.fn().mockResolvedValue({
      translatedText: "वीडियो देखना काम नहीं है!\n---\nप्लेलिस्ट बंद करो और अभी कोड लिखो।\n---\n15 मिनट में रूट बनाओ।",
      detectedSourceLanguage: "en-IN",
    }),
    ...overrides,
  };
}

describe("API /api/health", () => {
  it("reports non-sensitive key state without leaking env secrets", async () => {
    const req = new Request("https://kaamkar.vercel.app/api/health", {
      headers: {
        host: "kaamkar.vercel.app",
        "x-vercel-id": "bom1::test",
      },
    });
    const res = await handleHealth(req, {
      SARVAM_API_KEY: "sk_secret_never_leak_9999",
      KAAMKAR_ALLOW_PUBLIC_ENV_KEY: "false",
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({
      ok: true,
      isLocalHost: false,
      serverKeyAvailable: false,
      byokRequired: true,
      demoModeAvailable: true,
    });
    expect(JSON.stringify(json)).not.toContain("sk_");
    expect(JSON.stringify(json)).not.toContain("9999");
  });
});

describe("API /api/judge", () => {
  it("rejects public requests without BYOK key header (401)", async () => {
    const req = new Request("https://kaamkar.vercel.app/api/judge", {
      method: "POST",
      headers: {
        host: "kaamkar.vercel.app",
        "x-vercel-id": "bom1::test",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sprintGoal: "Finish API",
        defenseText: "Watched YouTube",
        personaId: "strict_amma",
        languageCode: "hi-IN",
      }),
    });

    const res = await handleJudge(req, {
      env: { SARVAM_API_KEY: "sk_local_only_123456", KAAMKAR_ALLOW_PUBLIC_ENV_KEY: "false" },
      createClient: () => makeFakeClient(),
      rateLimiter: new SlidingWindowRateLimiter({ windowMs: 60_000, maxRequests: 10 }),
    });
    expect(res.status).toBe(401);
  });

  it("judges valid JSON defense and enforces rate limits + error secret redaction", async () => {
    const limiter = new SlidingWindowRateLimiter({ windowMs: 60_000, maxRequests: 1 });
    const req1 = new Request("https://kaamkar.vercel.app/api/judge", {
      method: "POST",
      headers: {
        host: "kaamkar.vercel.app",
        "x-forwarded-for": "198.51.100.77",
        "x-sarvam-api-key": "sk_user_test_123456789",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sprintGoal: "Deploy authentication middleware",
        defenseText: "Renamed folders and updated prettier config",
        personaId: "founder_bhai",
        languageCode: "en-IN",
      }),
    });

    const res1 = await handleJudge(req1, {
      env: {},
      createClient: () => makeFakeClient(),
      rateLimiter: limiter,
    });
    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    expect(body1.verdict).toBe("BUSTED");
    expect(body1.excuseIndex).toBe(85);

    const req2 = new Request("https://kaamkar.vercel.app/api/judge", {
      method: "POST",
      headers: {
        host: "kaamkar.vercel.app",
        "x-forwarded-for": "198.51.100.77",
        "x-sarvam-api-key": "sk_user_test_123456789",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sprintGoal: "Deploy authentication middleware",
        defenseText: "Second try",
        personaId: "founder_bhai",
        languageCode: "en-IN",
      }),
    });
    const res2 = await handleJudge(req2, {
      env: {},
      createClient: () => makeFakeClient(),
      rateLimiter: limiter,
    });
    expect(res2.status).toBe(429);
  });

  it("handles multipart/form-data voice uploads cleanly and redacts leaked key from upstream error", async () => {
    const form = new FormData();
    form.append("sprintGoal", "Build webhook route");
    form.append("personaId", "strict_amma");
    form.append("languageCode", "hi-IN");
    form.append(
      "audio",
      new File([new Uint8Array([1, 2, 3, 4])], "clip.webm", { type: "audio/webm" })
    );

    const failingClient = makeFakeClient({
      transcribeAudio: vi
        .fn()
        .mockRejectedValue(new Error("Upstream 403 failed with sk_user_test_123456789")),
    });

    const req = new Request("http://localhost:3000/api/judge", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "x-sarvam-api-key": "sk_user_test_123456789",
      },
      body: form,
    });

    const res = await handleJudge(req, {
      env: {},
      createClient: () => failingClient,
      rateLimiter: new SlidingWindowRateLimiter({ windowMs: 60_000, maxRequests: 10 }),
    });
    expect(res.status).toBe(502);
    const json = await res.json();
    expect(json.error).not.toContain("sk_user_test_123456789");
    expect(json.error).toContain("[REDACTED");
  });

  it("rejects spoofed SVG screenshot payloads with 400", async () => {
    const svgBase64 = Buffer.from("<svg><script>alert(1)</script></svg>").toString("base64");
    const req = new Request("http://localhost:3000/api/judge", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "x-sarvam-api-key": "sk_user_test_123456789",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sprintGoal: "Ship dashboard",
        defenseText: "Built charts",
        screenshotDataUri: `data:image/png;base64,${svgBase64}`,
        personaId: "founder_bhai",
        languageCode: "en-IN",
      }),
    });

    const res = await handleJudge(req, {
      env: {},
      createClient: () => makeFakeClient(),
      rateLimiter: new SlidingWindowRateLimiter({ windowMs: 60_000, maxRequests: 10 }),
    });
    expect(res.status).toBe(400);
  });
});

describe("API /api/translate", () => {
  it("translates verdict lines via mayura:v1", async () => {
    const req = new Request("http://localhost:3000/api/translate", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "x-sarvam-api-key": "sk_user_test_123456789",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        roastHeadline: "VIDEOS ARE NOT COMMITS!",
        roastText: "Put down the playlist and write the handler now.",
        tacticalNextStep: "Create route handler in 15 mins.",
        sourceLanguageCode: "en-IN",
        targetLanguageCode: "hi-IN",
      }),
    });

    const res = await handleTranslate(req, {
      env: {},
      createClient: () => makeFakeClient(),
      rateLimiter: new SlidingWindowRateLimiter({ windowMs: 60_000, maxRequests: 10 }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.translatedHeadline).toBe("वीडियो देखना काम नहीं है!");
  });
});
