import { describe, expect, it, vi } from "vitest";
import { runJudgment, translateCourtVerdict, type SarvamJudgeClient } from "@/lib/judge-engine";
import { buildTelemetryFromSystemOne } from "@/lib/sarvam";

function createFakeClient(overrides: Partial<SarvamJudgeClient> = {}): SarvamJudgeClient {
  return {
    transcribeAudio: vi.fn().mockResolvedValue({
      transcript: "Bhai maine sirf YouTube video dekha aur VS Code theme change kiya.",
      languageCode: "hi-IN",
    }),
    evaluateDecision: vi.fn().mockResolvedValue({
      model: "sarvam-prism",
      excuseProbability: 0.89,
      realWorkProbability: 0.11,
      proofCredibility: 0.15,
      proofMatchScore: null,
      excuseSeverityScore: 8.4,
      evidenceType: "passive_consumption",
    }),
    generateRoastScript: vi.fn().mockResolvedValue({
      roastHeadline: "THEME SE DEPLOY NAHI HOTA!",
      roastText: "Theme badalne ko coding nahi kehte! Chup chaap 15 minute mein PR kholo.",
      tacticalNextStep: "Open the route file and write one failing test now.",
    }),
    synthesizeVerdictSpeech: vi.fn().mockResolvedValue({
      audioDataUri: "data:audio/wav;base64,UklGRiQAAABXQVZF",
      model: "bulbul:v4-flash",
      speaker: "roopa_hi_recovery",
    }),
    translateVerdict: vi.fn().mockResolvedValue({
      translatedText: "Changing themes is not coding! Open a PR in 15 minutes.",
      detectedSourceLanguage: "hi-IN",
    }),
    ...overrides,
  };
}

describe("judge-engine pipeline", () => {
  it("judges a text-only bluff as BUSTED using sarvam-prism, 105b, and bulbul TTS", async () => {
    const client = createFakeClient();

    const result = await runJudgment(client, {
      sprintGoal: "Ship payment webhook endpoint with tests",
      defenseText: "I cleaned my desk and watched 2 tutorial videos for clarity",
      personaId: "strict_amma",
      languageCode: "hi-IN",
    });

    expect(client.transcribeAudio).not.toHaveBeenCalled();
    expect(client.evaluateDecision).toHaveBeenCalledWith({
      sprintGoal: "Ship payment webhook endpoint with tests",
      defenseText: "I cleaned my desk and watched 2 tutorial videos for clarity",
      screenshotDataUri: undefined,
    });
    expect(result.verdict).toBe("BUSTED");
    expect(result.excuseIndex).toBe(89);
    expect(result.roastHeadline).toBe("THEME SE DEPLOY NAHI HOTA!");
    expect(result.audioUrl).toBe("data:audio/wav;base64,UklGRiQAAABXQVZF");
    expect(result.creditsMode).toBe("live");
  });

  it("transcribes audio + catches screenshot bluff via Clef proofMatchScore even if words sound confident", async () => {
    const client = createFakeClient({
      transcribeAudio: vi.fn().mockResolvedValue({
        transcript: "Everything is completely done and tested sir!",
        languageCode: "en-IN",
      }),
      evaluateDecision: vi.fn().mockResolvedValue({
        model: "clef",
        excuseProbability: 0.25,
        realWorkProbability: 0.75,
        proofCredibility: 0.38,
        proofMatchScore: 2.0, // Screenshot clearly shows distracting content instead of work!
        excuseSeverityScore: 6.8,
        evidenceType: "generic_bluff",
      }),
    });

    const result = await runJudgment(client, {
      sprintGoal: "Write SQL migrations",
      audioUpload: {
        buffer: Buffer.from("fake-audio-bytes"),
        filename: "defense.webm",
        mimeType: "audio/webm",
      },
      screenshotDataUri: "data:image/png;base64,iVBORw0KGgo=",
      personaId: "drill_officer",
      languageCode: "en-IN",
    });

    expect(client.transcribeAudio).toHaveBeenCalledTimes(1);
    expect(result.transcriptUsed).toBe("Everything is completely done and tested sir!");
    expect(result.hasScreenshot).toBe(true);
    expect(result.verdict).toBe("BUSTED");
    expect(result.proofMatchPercent).toBe(20);
  });

  it("awards SHIPPED when deliverables & screenshot proof both score high", async () => {
    const client = createFakeClient({
      evaluateDecision: vi.fn().mockResolvedValue({
        model: "clef",
        excuseProbability: 0.08,
        realWorkProbability: 0.92,
        proofCredibility: 0.94,
        proofMatchScore: 9.2,
        excuseSeverityScore: 0.8,
        evidenceType: "code_or_artifact",
      }),
      generateRoastScript: vi.fn().mockResolvedValue({
        roastHeadline: "CLEAN SHIP — CREDITS EARNED!",
        roastText: "Solid proof! Tests are green and webhook verifies cleanly.",
        tacticalNextStep: "Commit changes and take a 5-minute chai break.",
      }),
    });

    const result = await runJudgment(client, {
      sprintGoal: "Ship auth tests",
      defenseText: "Added 11 security unit tests and verified build passes",
      screenshotDataUri: "data:image/png;base64,iVBORw0KGgo=",
      personaId: "founder_bhai",
      languageCode: "en-IN",
    });

    expect(result.verdict).toBe("SHIPPED");
    expect(result.excuseIndex).toBe(8);
    expect(result.proofMatchPercent).toBe(92);
  });

  it("degrades gracefully when non-auth TTS errors occur without discarding the verdict", async () => {
    const client = createFakeClient({
      synthesizeVerdictSpeech: vi.fn().mockRejectedValue(new Error("TTS transient 503")),
    });

    const result = await runJudgment(client, {
      sprintGoal: "Finish API route",
      defenseText: "I scrolled Twitter for inspiration",
      personaId: "hype_dost",
      languageCode: "hi-IN",
    });

    expect(result.verdict).toBe("BUSTED");
    expect(result.audioUrl).toBeNull();
  });

  it("fails clearly when neither defenseText nor audible voice transcript is available", async () => {
    const client = createFakeClient({
      transcribeAudio: vi.fn().mockResolvedValue({ transcript: "   ", languageCode: null }),
    });

    await expect(
      runJudgment(client, {
        sprintGoal: "Finish UI",
        audioUpload: {
          buffer: Buffer.from("silence"),
          filename: "empty.webm",
          mimeType: "audio/webm",
        },
        personaId: "strict_amma",
        languageCode: "hi-IN",
      })
    ).rejects.toThrow(/defense/i);
  });

  it("maps raw SystemOne responses safely into calibrated JudgeDecisionTelemetry", () => {
    const telemetry = buildTelemetryFromSystemOne({
      model: "clef",
      hasScreenshot: true,
      answers: {
        is_excuse: { type: "noul", noul: 0.78 },
        evidence_type: {
          type: "choice",
          choice: "planning_only",
          confidence: 0.85,
          probabilities: { planning_only: 0.85 },
        },
        excuse_severity: {
          type: "score",
          score: 3.75,
          confidence: 0.7,
          legend: { "0": "low", "5": "high" },
          probabilities: { "4": 0.75 },
        },
        proof_match: {
          type: "score",
          score: 1.2,
          confidence: 0.8,
          legend: { "0": "none", "4": "full" },
          probabilities: { "1": 0.8 },
        },
      },
    });

    expect(telemetry.model).toBe("clef");
    expect(telemetry.excuseProbability).toBe(0.78);
    expect(telemetry.realWorkProbability).toBe(0.22);
    expect(telemetry.evidenceType).toBe("planning_only");
    expect(telemetry.excuseSeverityScore).toBe(7.5);
    expect(telemetry.proofMatchScore).toBe(3);
  });

  it("translates verdict text via mayura:v1", async () => {
    const client = createFakeClient();
    const out = await translateCourtVerdict(client, {
      roastHeadline: "THEME SE DEPLOY NAHI HOTA!",
      roastText: "Chup chaap PR kholo.",
      tacticalNextStep: "Write test now.",
      sourceLanguageCode: "hi-IN",
      targetLanguageCode: "en-IN",
    });

    expect(client.translateVerdict).toHaveBeenCalledTimes(1);
    expect(out.translatedRoastText).toContain("Open a PR");
  });
});
