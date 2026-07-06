"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FAILURE_MODES,
  CATEGORY_META,
  SEVERITY_META,
  type Severity,
} from "@/lib/failureModes";

/* ============================================================
   Failure Mode Explorer (Phase 11 centerpiece)
   A filterable, expandable grid of 8 production failure modes.
   Each card expands to show symptom → root cause → mitigation.
   ============================================================ */

type Filter = "all" | Severity;

export function FailureModeExplorer() {
  const [expanded, setExpanded] = useState<string | null>("unbounded-recursion");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered =
    filter === "all"
      ? FAILURE_MODES
      : FAILURE_MODES.filter((f) => f.severity === filter);

  return (
    <div className="space-y-5">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
          filter:
        </span>
        {(["all", "critical", "high", "medium"] as Filter[]).map((f) => {
          const active = filter === f;
          const cls =
            f === "critical"
              ? "border-rose-400/30 text-rose-200"
              : f === "high"
                ? "border-amber-400/30 text-amber-200"
                : f === "medium"
                  ? "border-cyan-400/30 text-cyan-200"
                  : "border-white/15 text-white/70";
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-[0.64rem] capitalize transition ${
                active ? `${cls} bg-white/10` : "border-white/8 text-white/40 hover:text-white/70"
              }`}
            >
              {f}
              <span className="ml-1.5 text-white/30">
                {f === "all"
                  ? FAILURE_MODES.length
                  : FAILURE_MODES.filter((fm) => fm.severity === f).length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Card grid */}
      <div className="grid gap-3 lg:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {filtered.map((fm) => {
            const sev = SEVERITY_META[fm.severity];
            const cat = CATEGORY_META[fm.category];
            const isOpen = expanded === fm.id;

            return (
              <motion.div
                key={fm.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className={`overflow-hidden rounded-2xl border bg-ink-950/50 transition ${
                  isOpen ? `${sev.cls.split(" ")[0]}` : "border-white/8"
                }`}
              >
                {/* header (clickable) */}
                <button
                  onClick={() => setExpanded(isOpen ? null : fm.id)}
                  className="flex w-full items-start gap-3 p-4 text-left"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-lg">
                    {fm.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[0.58rem] text-white/30">
                        FM{String(fm.num).padStart(2, "0")}
                      </span>
                      <span
                        className={`rounded-full border px-1.5 py-0.5 font-mono text-[0.52rem] ${sev.cls}`}
                      >
                        {sev.icon} {sev.label}
                      </span>
                    </div>
                    <h3 className="mt-1 text-[0.86rem] font-semibold leading-tight text-white">
                      {fm.title}
                    </h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className={`rounded border border-white/10 bg-white/[0.02] px-1.5 py-0.5 font-mono text-[0.52rem] text-white/45`}
                      >
                        {cat.label}
                      </span>
                      <span className="truncate font-mono text-[0.52rem] text-white/30">
                        {fm.relatedConcept}
                      </span>
                    </div>
                  </div>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    className="mt-1 text-white/30"
                  >
                    ▾
                  </motion.span>
                </button>

                {/* expandable detail */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="space-y-3 border-t border-white/8 px-4 py-4">
                        <DetailRow
                          tag="SYMPTOM"
                          icon="🩺"
                          color="text-rose-300/80"
                          text={fm.symptom}
                        />
                        <DetailRow
                          tag="ROOT CAUSE"
                          icon="🔬"
                          color="text-amber-300/80"
                          text={fm.rootCause}
                        />
                        <DetailRow
                          tag="MITIGATION"
                          icon="🛡️"
                          color="text-emerald-300/80"
                          text={fm.mitigation}
                        />
                        <div className="overflow-hidden rounded-lg border border-white/10 bg-ink-950/70">
                          <div className="border-b border-white/8 px-3 py-1.5 font-mono text-[0.54rem] uppercase tracking-widest text-white/30">
                            fix pattern
                          </div>
                          <pre className="overflow-x-auto px-3 py-2.5 text-[0.7rem] leading-relaxed">
                            <code className="font-mono text-cyan-100/80">{fm.codeHint}</code>
                          </pre>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

function DetailRow({
  tag,
  icon,
  color,
  text,
}: {
  tag: string;
  icon: string;
  color: string;
  text: string;
}) {
  return (
    <div>
      <div className={`flex items-center gap-1.5 font-mono text-[0.56rem] uppercase tracking-widest ${color}`}>
        <span>{icon}</span>
        <span>{tag}</span>
      </div>
      <p className="mt-1 text-[0.8rem] leading-relaxed text-white/65">{text}</p>
    </div>
  );
}
