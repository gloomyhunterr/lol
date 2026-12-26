"use client";

import { useState } from "react";
import { Archive, Trash2 } from "lucide-react";
import { calculateDocketStats } from "@/lib/graveyard-storage";
import { getPersonaById } from "@/lib/personas";
import type { JudgeResult } from "@/lib/types";

interface ExcuseGraveyardProps {
  entries: JudgeResult[];
  activeId: string | null;
  onSelectEntry: (entry: JudgeResult) => void;
  onClearHistory: () => void;
}

export function ExcuseGraveyard({
  entries,
  activeId,
  onSelectEntry,
  onClearHistory,
}: ExcuseGraveyardProps) {
  const [filter, setFilter] = useState<"ALL" | "BUSTED" | "SHIPPED">("ALL");

  const stats = calculateDocketStats(entries);
  const filtered =
    filter === "ALL" ? entries : entries.filter((item) => item.verdict === filter);

  return (
    <section aria-label="Excuse graveyard docket" className="docket-card bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14110F] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Archive className="h-4 w-4 text-[#FF4D00]" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold tracking-tight">
            05 · COURT DOCKET & EXCUSE GRAVEYARD
          </h2>
          <span className="border border-[#14110F] bg-[#F4EEE4] px-2 py-0.5 font-mono-tabular text-[11px] font-bold">
            {entries.length} FILED
          </span>
          {stats.total > 0 && (
            <>
              <span className="border border-[#14110F] bg-[#ECFDF3] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#127A4B]">
                {stats.shipRatePercent}% SHIP RATE
              </span>
              <span className="border border-[#14110F] bg-[#FEF2F2] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#D92D20]">
                AVG {stats.avgExcusePercent}% EXCUSE
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "BUSTED", "SHIPPED"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`border-2 border-[#14110F] px-2.5 py-1 font-mono-tabular text-[11px] font-bold ${
                filter === tab ? "bg-[#14110F] text-white" : "bg-[#FBF8F3] text-[#14110F]"
              }`}
            >
              {tab}
            </button>
          ))}

          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="border-2 border-[#14110F] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-bold text-[#D92D20] hover:bg-[#fee2e2]"
            >
              <span className="flex items-center gap-1">
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Clear
              </span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-xs font-medium text-[#5A534C]">
          No cases filed under {filter} yet. Run a demo docket or plead your sprint above.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isBusted = item.verdict === "BUSTED";
            const isCurrent = item.id === activeId;
            const persona = getPersonaById(item.personaId);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectEntry(item)}
                className={`border-2 border-[#14110F] p-3 text-left transition-all ${
                  isCurrent
                    ? "bg-[#FFF0E8] shadow-[3px_3px_0_#14110F]"
                    : "bg-[#FBF8F3] hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`border border-[#14110F] px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold ${
                      isBusted
                        ? "bg-[#FEF2F2] text-[#D92D20]"
                        : "bg-[#ECFDF3] text-[#127A4B]"
                    }`}
                  >
                    {item.verdict} · {item.excuseIndex}% EXCUSE
                  </span>
                  <span className="font-mono-tabular text-[10px] font-bold text-[#5A534C]">
                    {persona.name}
                  </span>
                </div>
                <p className="mt-2 line-clamp-1 text-xs font-extrabold text-[#14110F]">
                  {item.sprintGoal}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-[#5A534C]">
                  “{item.roastText}”
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
