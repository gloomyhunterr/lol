import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SarvamAI } from "sarvamai";
import {
  COACH_PERSONAS,
  SUPPORTED_LANGUAGES,
  getPersonaVoiceConfig,
  isSupportedLanguage,
  isSupportedPersona,
} from "@/lib/personas";
import { DEMO_CASES } from "@/lib/demo-presets";

describe("personas & language catalogs", () => {
  it("exposes 4 distinct courtroom coach personas and at least 8 valid Sarvam TTS languages", () => {
    expect(COACH_PERSONAS).toHaveLength(4);
    expect(SUPPORTED_LANGUAGES.length).toBeGreaterThanOrEqual(8);

    const validLanguages = new Set<string>(Object.values(SarvamAI.TextToSpeechLanguage));
    const validSpeakers = new Set<string>(Object.values(SarvamAI.TextToSpeechSpeaker));

    for (const lang of SUPPORTED_LANGUAGES) {
      expect(validLanguages.has(lang.code)).toBe(true);
      expect(isSupportedLanguage(lang.code)).toBe(true);

      for (const persona of COACH_PERSONAS) {
        expect(isSupportedPersona(persona.id)).toBe(true);
        const cfg = getPersonaVoiceConfig(persona.id, lang.code);
        expect(["bulbul:v4-flash", "bulbul:v3"]).toContain(cfg.model);
        expect(validSpeakers.has(cfg.speaker)).toBe(true);
        expect(cfg.pace).toBeGreaterThanOrEqual(0.5);
        expect(cfg.pace).toBeLessThanOrEqual(2.0);
      }
    }
  });
});

describe("demo presets", () => {
  it("provides instant 0-credit demo cases covering both BUSTED and SHIPPED verdicts", () => {
    expect(DEMO_CASES).toHaveLength(2);
    const verdicts = DEMO_CASES.map((c) => c.result.verdict);
    expect(verdicts).toContain("BUSTED");
    expect(verdicts).toContain("SHIPPED");

    for (const demo of DEMO_CASES) {
      expect(demo.result.audioUrl).toMatch(/^\/demo\/[a-z0-9-]+\.wav$/);
      expect(demo.result.transcriptUsed.length).toBeGreaterThan(10);
      expect(demo.result.roastText.length).toBeGreaterThan(10);

      const relPath = demo.result.audioUrl!.replace(/^\//, "");
      const absPath = path.join(process.cwd(), "public", relPath);
      const buf = fs.readFileSync(absPath);
      expect(buf.byteLength).toBeGreaterThan(10_000);
      expect(buf.subarray(0, 4).toString("ascii")).toBe("RIFF");
    }
  });
});
