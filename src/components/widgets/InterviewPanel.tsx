"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  QUESTIONS,
  DIFFICULTY_META,
  TAG_COLOR,
  type Difficulty,
} from "@/lib/interviewQuestions";

/* ============================================================
   The Recruiter Defense Panel (Phase 12 centerpiece)
   An accordion of 10 senior-grade interview questions.
   Each expands to reveal: thesis → deep points →
   the senior differentiator → an anchor code/formula.
   ============================================================ */

type Filter = "all" | Difficulty;

export function InterviewPanel() {
  const [open, setOpen] = useState<string | null>("q1");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered =
    filter === "all" ? QUESTIONS : QUESTIONS.filter((q) => q.difficulty === filter);

  return (
    <div className="space-y-5">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
          filter by level:
        </span>
        {(["all", "senior", "staff", "principal"] as Filter[]).map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-[0.64rem] capitalize transition ${
                active
                  ? "border-white/20 bg-white/10 text-white"
                  : "border-white/8 text-white/40 hover:text-white/70"
              }`}
            >
              {f}
              <span className="ml-1.5 text-white/30">
                {f === "all"
                  ? QUESTIONS.length
                  : QUESTIONS.filter((q) => q.difficulty === f).length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Accordion list */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((q) => {
            const diff = DIFFICULTY_META[q.difficulty];
            const isOpen = open === q.id;

            return (
              <motion.div
                key={q.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className={`overflow-hidden rounded-2xl border bg-ink-950/50 transition ${
                  isOpen ? "border-cyan-400/25" : "border-white/8"
                }`}
              >
                {/* Question header */}
                <button
                  onClick={() => setOpen(isOpen ? null : q.id)}
                  className="flex w-full items-start gap-4 p-5 text-left"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] font-mono text-xs text-white/50">
                    {String(q.num).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[0.52rem] ${diff.cls}`}>
                        {diff.label}
                      </span>
                      {q.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded border border-white/8 bg-white/[0.02] px-1.5 py-0.5 font-mono text-[0.52rem] text-white/40"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <h3 className="text-[0.88rem] font-medium leading-relaxed text-white/90">
                      {q.question}
                    </h3>
                  </div>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    className="mt-1 shrink-0 text-white/30"
                  >
                    ▾
                  </motion.span>
                </button>

                {/* Answer body */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="space-y-4 border-t border-white/8 px-5 py-5">
                        {/* Thesis */}
                        <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/[0.04] p-4">
                          <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[0.56rem] uppercase tracking-widest text-cyan-300/80">
                            <span>🎯</span>
                            <span>the answer in one breath</span>
                          </div>
                          <p className="text-[0.84rem] leading-relaxed text-white/85">
                            {q.thesis}
                          </p>
                        </div>

                        {/* Deep points */}
                        <div className="space-y-3">
                          <div className="font-mono text-[0.56rem] uppercase tracking-widest text-white/35">
                            ⚙️ the deeper justification
                          </div>
                          {q.points.map((p, i) => (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.06 }}
                              className="rounded-lg border border-white/8 bg-white/[0.015] p-3"
                            >
                              <h4 className="text-[0.8rem] font-semibold text-white/85">
                                {p.heading}
                              </h4>
                              <p className="mt-1 text-[0.78rem] leading-relaxed text-white/60">
                                {p.body}
                              </p>
                            </motion.div>
                          ))}
                        </div>

                        {/* Differentiator */}
                        <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
                          <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[0.56rem] uppercase tracking-widest text-amber-300/80">
                            <span>⭐</span>
                            <span>the senior differentiator</span>
                          </div>
                          <p className="text-[0.8rem] leading-relaxed text-white/70">
                            {q.differentiator}
                          </p>
                        </div>

                        {/* Anchor */}
                        <div className="overflow-hidden rounded-lg border border-white/10 bg-ink-950/70">
                          <div className="border-b border-white/8 px-3 py-1.5 font-mono text-[0.54rem] uppercase tracking-widest text-white/30">
                            anchor · code or formula
                          </div>
                          <pre className="overflow-x-auto px-3 py-2.5">
                            <code className="font-mono text-[0.74rem] text-emerald-200/80">
                              {q.anchor}
                            </code>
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
