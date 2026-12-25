"use client";

import { Play, Sparkles } from "lucide-react";
import { DEMO_CASES } from "@/lib/demo-presets";
import type { DemoCase } from "@/lib/types";

interface DemoShowcaseBarProps {
  activeDemoId: string | null;
  onSelectDemo: (demo: DemoCase) => void;
}

export function DemoShowcaseBar({ activeDemoId, onSelectDemo }: DemoShowcaseBarProps) {
  return (
    <section
      aria-label="Zero-credit hackathon demos"
      className="docket-card bg-[#F4EEE4] p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[#14110F] bg-[#14110F] text-[#FF4D00]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#14110F]">
              Instant Zero-Credit Judge Mode
            </p>
            <p className="text-xs text-[#5A534C] sm:text-sm">
              Click either docket below to hear pre-baked Sarvam Bulbul voice verdicts & inspect calibrated Prism/Clef telemetry with{" "}
              <strong className="text-[#14110F]">0 API credits</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {DEMO_CASES.map((demo) => {
            const isSelected = activeDemoId === demo.id;
            const isBusted = demo.result.verdict === "BUSTED";
            return (
              <button
                key={demo.id}
                type="button"
                onClick={() => onSelectDemo(demo)}
                className={`docket-btn flex items-center gap-2 px-3.5 py-2 text-left text-xs font-bold transition-colors ${
                  isSelected
                    ? "bg-[#14110F] text-[#FBF8F3]"
                    : "bg-white text-[#14110F] hover:bg-[#FFF0E8]"
                }`}
              >
                <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                <span>{demo.label}</span>
                <span
                  className={`border border-[#14110F] px-1.5 py-0.5 font-mono-tabular text-[10px] font-extrabold ${
                    isBusted
                      ? "bg-[#FEF2F2] text-[#D92D20]"
                      : "bg-[#ECFDF3] text-[#127A4B]"
                  }`}
                >
                  {demo.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
