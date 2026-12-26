import { describe, expect, it } from "vitest";
import { analyzeExcuseRadar, formatShareVerdictText } from "@/lib/excuse-radar";
import { calculateDocketStats } from "@/lib/graveyard-storage";
import { DEMO_CASES } from "@/lib/demo-presets";

describe("analyzeExcuseRadar", () => {
  it("flags Hinglish bluff excuses with high risk score and multiple signal pills", () => {
    const res = analyzeExcuseRadar(
      "Bhai honestly I changed my VS Code theme, watched 2 YouTube tutorial videos, and code kal subah pakka."
    );
    expect(res.riskLevel).toBe("HIGH");
    expect(res.riskScore).toBeGreaterThanOrEqual(65);
    const codes = res.signals.map((s) => s.code);
    expect(codes).toContain("PASSIVE_MEDIA");
    expect(codes).toContain("VANITY_BUSYWORK");
    expect(codes).toContain("DELAY_PROMISE");
  });

  it("rewards concrete engineering proof with LOW risk and CONCRETE_PROOF signal", () => {
    const res = analyzeExcuseRadar(
      "Built the webhook route, vitest suite passed green, and deployed commit 57f631b."
    );
    expect(res.riskLevel).toBe("LOW");
    expect(res.riskScore).toBeLessThanOrEqual(25);
    expect(res.signals.some((s) => s.code === "CONCRETE_PROOF")).toBe(true);
  });

  it("handles empty or whitespace-only text cleanly without dividing by zero", () => {
    expect(analyzeExcuseRadar("   ")).toEqual({
      riskScore: 0,
      riskLevel: "LOW",
      signals: [],
    });
  });

  it("caps long untrusted input strings cleanly", () => {
    const huge = "tutorial ".repeat(500);
    const res = analyzeExcuseRadar(huge);
    expect(res.riskScore).toBeLessThanOrEqual(100);
    expect(res.riskScore).toBeGreaterThanOrEqual(0);
  });
});

describe("formatShareVerdictText", () => {
  it("formats courtroom share summary and scrubs any sk_ tokens", () => {
    const sample = {
      ...DEMO_CASES[0].result,
      sprintGoal: "Test key sk_secret_1234567890 handling",
    };
    const summary = formatShareVerdictText(sample);
    expect(summary).toContain("KAAMKAR VERDICT: BUSTED");
    expect(summary).toContain("Excuse Index: 91%");
    expect(summary).not.toContain("sk_secret_1234567890");
    expect(summary).toContain("[REDACTED_KEY]");
  });
});

describe("calculateDocketStats", () => {
  it("returns zero stats for empty docket and exact percentages for mixed cases", () => {
    expect(calculateDocketStats([])).toEqual({
      total: 0,
      shipped: 0,
      busted: 0,
      shipRatePercent: 0,
      avgExcusePercent: 0,
    });

    const stats = calculateDocketStats([DEMO_CASES[0].result, DEMO_CASES[1].result]);
    expect(stats).toEqual({
      total: 2,
      shipped: 1,
      busted: 1,
      shipRatePercent: 50,
      avgExcusePercent: 50,
    });
  });
});
