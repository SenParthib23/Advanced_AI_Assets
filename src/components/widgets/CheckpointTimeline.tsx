"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Checkpoint Timeline / Time-Travel (Phase 5 centerpiece)
   A thread is a list of durable checkpoints. The user can:
   - scrub through the checkpoint history (the "main" timeline)
   - inspect each snapshot's fully-reduced state
   - REWIND to an earlier checkpoint
   - BRANCH a new timeline (thread_id) from that checkpoint
   ============================================================ */

interface Snapshot {
  step: number;
  node: string;
  msgs: string[];
  score: number;
  note: string;
}

// The "main" thread — a single linear history of checkpoints
const MAIN_THREAD: Snapshot[] = [
  {
    step: 0,
    node: "__start__",
    msgs: ["User: Plan a 3-day Tokyo trip"],
    score: 0,
    note: "Initial state injected. checkpoint_id = ckpt-0 created under thread-1.",
  },
  {
    step: 1,
    node: "agent",
    msgs: ["User: Plan a 3-day Tokyo trip", "Agent: tool_call(flights)"],
    score: 10,
    note: "Agent reasoned, requested flight search. State snapshotted → ckpt-1.",
  },
  {
    step: 2,
    node: "tools",
    msgs: [
      "User: Plan a 3-day Tokyo trip",
      "Agent: tool_call(flights)",
      "Tool: found $650 flights",
    ],
    score: 25,
    note: "Flights tool returned. Observe → reason loop continues. → ckpt-2.",
  },
  {
    step: 3,
    node: "agent",
    msgs: [
      "User: Plan a 3-day Tokyo trip",
      "Agent: tool_call(flights)",
      "Tool: found $650 flights",
      "Agent: tool_call(hotels)",
    ],
    score: 40,
    note: "Agent now asks for hotels. → ckpt-3.",
  },
  {
    step: 4,
    node: "tools",
    msgs: [
      "...",
      "Agent: tool_call(hotels)",
      "Tool: $120/night in Shinjuku",
    ],
    score: 65,
    note: "Hotels returned. This is the divergence point — a branch will fork here.",
  },
  {
    step: 5,
    node: "agent",
    msgs: ["...", "Tool: $120/night in Shinjuku", "Agent: FINAL itinerary"],
    score: 80,
    note: "Agent produced a final itinerary. → ckpt-5. Loop halts at END.",
  },
];

// A branch that forks from main step 4 (rewind to ckpt-4, different path)
const BRANCH_THREAD: Snapshot[] = [
  {
    step: 5,
    node: "agent (rewind+edit)",
    msgs: ["...", "Tool: $120/night in Shinjuku", "Human edits: prefer ryokan"],
    score: 60,
    note: "Human rewound to ckpt-4, edited the state (prefer ryokan), and resumed. New thread-2 forks from ckpt-4.",
  },
  {
    step: 6,
    node: "tools",
    msgs: ["...", "Human edits: prefer ryokan", "Tool: ryokan $200/night"],
    score: 70,
    note: "A DIFFERENT tool call runs — the ryokan search. Same start, divergent path.",
  },
  {
    step: 7,
    node: "agent",
    msgs: ["...", "Tool: ryokan $200/night", "Agent: FINAL (ryokan)"],
    score: 90,
    note: "Divergent itinerary produced. Same input, different outcome via branching. Deterministic replay guarantees reproducibility.",
  },
];

export function CheckpointTimeline() {
  const [active, setActive] = useState(5); // currently viewed checkpoint
  const [showBranch, setShowBranch] = useState(false);

  // which timeline + index
  const onMain = active <= 5;
  const onBranch = active >= 100;
  const branchIdx = active - 100;
  const snap: Snapshot = onMain
    ? MAIN_THREAD[active]
    : BRANCH_THREAD[branchIdx];

  const totalMain = MAIN_THREAD.length;
  const totalBranch = BRANCH_THREAD.length;
  const forkStep = 4;

  return (
    <div className="space-y-5">
      {/* Timeline visual */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60 grid-overlay">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
              thread-1 · main timeline
            </span>
          </div>
          <span className="font-mono text-[0.62rem] text-white/35">
            {totalMain} checkpoints
          </span>
        </div>

        {/* main line */}
        <div className="px-5 pb-3">
          <div className="relative">
            {/* the rail */}
            <div className="absolute left-0 right-0 top-3 h-0.5 bg-white/10" />
            <motion.div
              className="absolute left-0 top-3 h-0.5 bg-gradient-to-r from-cyan-400 to-violet-400"
              animate={{
                width:
                  active <= 5
                    ? `${(active / (totalMain - 1)) * 100}%`
                    : "100%",
              }}
              transition={{ duration: 0.4 }}
            />
            <div className="relative flex justify-between">
              {MAIN_THREAD.map((s, i) => {
                const viewed = (onMain && active === i) || (onBranch && i === forkStep + 0);
                const isFork = i === forkStep;
                return (
                  <button
                    key={i}
                    onClick={() => {
                      setActive(i);
                      setShowBranch(false);
                    }}
                    className="group relative flex flex-col items-center"
                    style={{ zIndex: isFork ? 5 : 2 }}
                  >
                    <motion.span
                      animate={{
                        scale: viewed ? 1.25 : 1,
                        backgroundColor: viewed ? "#22d3ee" : "#ffffff20",
                      }}
                      className={`z-10 mt-1.5 h-3 w-3 rounded-full ring-2 ring-ink-950 ${
                        viewed ? "shadow-[0_0_10px_#22d3ee]" : ""
                      }`}
                    />
                    {isFork && (
                      <span className="absolute -top-1 h-3 w-3 rounded-full border-2 border-amber-400 bg-ink-950" />
                    )}
                    <span className="mt-2 font-mono text-[0.55rem] text-white/40 group-hover:text-white/70">
                      ckpt-{s.step}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* branch */}
        <AnimatePresence>
          {showBranch && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="overflow-hidden border-t border-amber-400/15"
            >
              <div className="px-5 pb-4 pt-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="font-mono text-[0.62rem] uppercase tracking-widest text-amber-300/80">
                    thread-2 · branched from ckpt-{forkStep}
                  </span>
                </div>
                <div className="relative pl-6">
                  {/* fork connector */}
                  <svg
                    className="absolute -top-7 left-2 text-amber-400/50"
                    width="40"
                    height="44"
                    viewBox="0 0 40 44"
                    fill="none"
                  >
                    <path
                      d="M20 0 C20 16, 4 20, 4 40"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeDasharray="3 4"
                    />
                  </svg>
                  <div className="relative">
                    <div className="absolute left-0 top-3 h-[calc(100%-1.5rem)] w-0.5 bg-amber-400/30" />
                    <div className="relative flex justify-between pl-5">
                      {BRANCH_THREAD.map((s, j) => {
                        const viewed = onBranch && branchIdx === j;
                        return (
                          <button
                            key={j}
                            onClick={() => setActive(100 + j)}
                            className="group relative flex flex-col items-center"
                          >
                            <motion.span
                              animate={{
                                scale: viewed ? 1.25 : 1,
                                backgroundColor: viewed ? "#fbbf24" : "#fbbf2430",
                              }}
                              className={`mt-1.5 h-3 w-3 rounded-full ring-2 ring-ink-950 ${
                                viewed ? "shadow-[0_0_10px_#fbbf24]" : ""
                              }`}
                            />
                            <span className="mt-2 font-mono text-[0.55rem] text-amber-200/40 group-hover:text-amber-200/70">
                              ckpt-{s.step}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* legend */}
        <div className="flex flex-wrap items-center gap-4 border-t border-white/8 px-4 py-2.5">
          <Legend dot="bg-cyan-400" label="checkpoint" />
          <Legend dot="bg-amber-400 ring-2 ring-ink-950" label="fork point" />
          <Legend dot="bg-white/20" label="unvisited" />
        </div>
      </div>

      {/* actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActive(Math.max(0, active - 1))}
          disabled={onMain ? active === 0 : branchIdx === 0}
          className="rounded-lg border border-white/10 px-4 py-2 font-mono text-xs text-white/60 transition enabled:hover:bg-white/5 disabled:opacity-30"
        >
          ◀ rewind
        </button>
        <button
          onClick={() => {
            setActive(Math.min(totalMain - 1, active + 1));
            setShowBranch(false);
          }}
          disabled={onMain && active === totalMain - 1}
          className="rounded-lg border border-white/10 px-4 py-2 font-mono text-xs text-white/60 transition enabled:hover:bg-white/5 disabled:opacity-30"
        >
          forward ▶
        </button>
        <button
          onClick={() => {
            setActive(forkStep);
            setShowBranch(true);
          }}
          className={`rounded-lg border px-4 py-2 font-mono text-xs transition ${
            showBranch
              ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
              : "border-amber-400/25 text-amber-200/70 hover:bg-amber-400/10"
          }`}
        >
          ⎇ branch from ckpt-{forkStep}
        </button>
        <button
          onClick={() => {
            setActive(totalMain - 1);
            setShowBranch(false);
          }}
          className="ml-auto rounded-lg border border-white/8 px-4 py-2 font-mono text-xs text-white/40 transition hover:text-white/70"
        >
          ↺ reset to latest
        </button>
      </div>

      {/* Inspector */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3 }}
          className="grid gap-4 lg:grid-cols-[1.3fr_1fr]"
        >
          {/* snapshot state */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
                checkpoint state · ckpt-{snap.step}
              </span>
              <span className="rounded-md border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 font-mono text-[0.6rem] text-violet-200">
                node: {snap.node}
              </span>
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="font-mono text-[0.6rem] uppercase tracking-widest text-white/30">
                messages channel
              </div>
              {snap.msgs.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="truncate rounded-lg border border-white/8 bg-white/[0.02] px-3 py-1.5 font-mono text-[0.74rem] text-white/65"
                  title={m}
                >
                  {m}
                </motion.div>
              ))}
            </div>
          </div>

          {/* meta */}
          <div className="flex flex-col gap-3">
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
                progress / quality score
              </div>
              <div className="mt-2 flex items-end gap-2">
                <span className="font-mono text-2xl font-semibold text-cyan-300">
                  {snap.score}
                </span>
                <span className="mb-1 text-[0.65rem] text-white/35">/ 100</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/8">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
                  animate={{ width: `${snap.score}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
            <div className="flex-1 rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
                what happened here
              </div>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-white/60">
                {snap.note}
              </p>
            </div>
            <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.03] p-3">
              <div className="flex items-center gap-2 font-mono text-[0.62rem] text-cyan-200">
                <span>💾</span>
                <span>
                  {onBranch ? "thread-2" : "thread-1"} · ckpt-{snap.step}
                </span>
              </div>
              <p className="mt-1.5 text-[0.72rem] leading-relaxed text-white/45">
                Because this snapshot is durable, you can restore{" "}
                <em>exactly</em> this state at any time — even after the run
                ended — and replay forward deterministically.
              </p>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
      <span className="font-mono text-[0.6rem] text-white/40">{label}</span>
    </div>
  );
}
