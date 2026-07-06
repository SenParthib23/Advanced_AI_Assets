"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Human-in-the-Loop Approval Simulator (Phase 6 centerpiece)
   Walks through the full pause → persist → resume lifecycle:
   1. Agent proposes a sensitive tool call
   2. Graph HITS the interrupt node → FREEZES
   3. State is checkpointed (durable)
   4. Human reviews: approve / reject / edit
   5. Graph RESUMES from the exact frozen checkpoint
   ============================================================ */

type Stage =
  | "running"
  | "frozen"
  | "reviewing"
  | "approved"
  | "rejected"
  | "edited";

const FLOW_NODES = [
  { id: "agent", label: "agent", x: 40, color: "#a78bfa" },
  { id: "review", label: "human_review", x: 200, color: "#fbbf24", interrupt: true },
  { id: "tools", label: "execute_tool", x: 360, color: "#34d399" },
  { id: "end", label: "__end__", x: 480, color: "#22d3ee" },
];

const PROPOSED = {
  tool: "send_email",
  args: "{ to: 'client@corp.com', body: 'Refund approved: $4,200' }",
};

export function HumanInTheLoopSimulator() {
  const [stage, setStage] = useState<Stage>("running");
  const [editValue, setEditValue] = useState(PROPOSED.args);
  const [resumeNote, setResumeNote] = useState("");

  const frozen = stage === "frozen" || stage === "reviewing";
  const resumed = stage === "approved" || stage === "rejected" || stage === "edited";

  function reset() {
    setStage("running");
    setEditValue(PROPOSED.args);
    setResumeNote("");
  }

  function startReview() {
    setStage("frozen");
    setTimeout(() => setStage("reviewing"), 600);
  }

  function decide(decision: Stage, note: string) {
    setStage(decision);
    setResumeNote(note);
  }

  return (
    <div className="space-y-5">
      {/* Flow visual */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60 grid-overlay">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
            graph execution
          </span>
          <StageChip stage={stage} />
        </div>

        <svg viewBox="0 0 540 150" className="block w-full">
          <defs>
            <marker id="hl-cyan" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#22d3ee" />
            </marker>
          </defs>

          {/* edges */}
          <line x1="120" y1="75" x2="190" y2="75" stroke="#22d3ee" strokeOpacity="0.4" strokeWidth="1.8" markerEnd="url(#hl-cyan)" />
          <line x1="280" y1="75" x2="350" y2="75" stroke={resumed ? "#22d3ee" : "#ffffff18"} strokeOpacity={resumed ? 0.6 : 1} strokeWidth="1.8" markerEnd="url(#hl-cyan)" />
          <line x1="430" y1="75" x2="470" y2="75" stroke={stage === "approved" || stage === "edited" ? "#22d3ee" : "#ffffff18"} strokeOpacity={stage === "approved" || stage === "edited" ? 0.6 : 1} strokeWidth="1.8" markerEnd="url(#hl-cyan)" />

          {/* interrupt marker */}
          <g>
            <line x1="200" y1="30" x2="280" y2="30" stroke="#fbbf24" strokeWidth="2" strokeDasharray="3 3" />
            <text x="240" y="22" textAnchor="middle" fill="#fbbf24" fontSize="9" fontFamily="ui-monospace, monospace" fontWeight={600}>
              ⏸ interrupt_before
            </text>
          </g>

          {/* nodes */}
          {FLOW_NODES.map((n) => {
            const isActive =
              (n.id === "agent" && stage === "running") ||
              (n.id === "review" && frozen) ||
              (n.id === "tools" && (stage === "approved" || stage === "edited")) ||
              (n.id === "end" && stage === "approved");
            const w = n.id === "review" ? 88 : 80;
            const h = 46;
            return (
              <g key={n.id}>
                {(isActive || (n.id === "review" && resumed)) && (
                  <circle cx={n.x + w / 2} cy={75} r="32" fill="none" stroke={n.color} strokeOpacity="0.4" strokeWidth="1.5">
                    <animate attributeName="r" values="28;38;28" dur="1.4s" repeatCount="indefinite" />
                    <animate attributeName="stroke-opacity" values="0.4;0.05;0.4" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                )}
                <rect
                  x={n.x}
                  y={75 - h / 2}
                  width={w}
                  height={h}
                  rx="11"
                  fill={`${n.color}${isActive || (n.id === "review" && resumed) ? "22" : "10"}`}
                  stroke={n.color}
                  strokeWidth={isActive ? 2 : 1.3}
                />
                <text x={n.x + w / 2} y={75 + 4} textAnchor="middle" fill="#fff" fontSize="10" fontWeight={600} fontFamily="ui-monospace, monospace">
                  {n.label}
                </text>
                {n.interrupt && (
                  <text x={n.x + w / 2} y={75 + h / 2 + 14} textAnchor="middle" fill="#fbbf24" fontSize="8" fontFamily="ui-monospace, monospace">
                    🛑 interrupt node
                  </text>
                )}
              </g>
            );
          })}

          {/* freeze overlay */}
          <AnimatePresence>
            {frozen && (
              <motion.rect
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                x="0" y="0" width="540" height="150"
                fill="#0a0c12" fillOpacity="0.35"
              />
            )}
          </AnimatePresence>
        </svg>

        {/* checkpoint indicator */}
        <div className="border-t border-white/8 px-4 py-2.5">
          <AnimatePresence mode="wait">
            <motion.div
              key={stage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              {frozen ? (
                <>
                  <span className="text-amber-300">🧊</span>
                  <span className="font-mono text-[0.66rem] text-amber-200/80">
                    checkpoint persisted · ckpt-N saved · thread paused at human_review
                  </span>
                </>
              ) : resumed ? (
                <>
                  <span className="text-emerald-300">▶</span>
                  <span className="font-mono text-[0.66rem] text-emerald-200/80">
                    resumed from ckpt-N · {resumeNote}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-violet-300">▶</span>
                  <span className="font-mono text-[0.66rem] text-white/45">
                    agent node running · proposing tool call…
                  </span>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls / review panel */}
      <AnimatePresence mode="wait">
        {stage === "running" ? (
          <motion.div
            key="running"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-2xl border border-white/8 bg-white/[0.02] p-5"
          >
            <div className="font-mono text-[0.6rem] uppercase tracking-widest text-white/35">
              agent proposed a sensitive action
            </div>
            <div className="mt-3 space-y-2">
              <div className="rounded-lg border border-violet-400/20 bg-violet-400/[0.04] px-3 py-2">
                <span className="font-mono text-[0.66rem] text-violet-300/70">tool:</span>{" "}
                <span className="font-mono text-[0.78rem] text-white">{PROPOSED.tool}</span>
              </div>
              <div className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                <span className="font-mono text-[0.66rem] text-white/40">args:</span>{" "}
                <span className="font-mono text-[0.74rem] text-white/70">{PROPOSED.args}</span>
              </div>
            </div>
            <p className="mt-3 text-[0.8rem] leading-relaxed text-white/50">
              This sends a real email to a client. The graph will hit the{" "}
              <code className="rounded bg-white/8 px-1 font-mono text-[0.7rem]">human_review</code>{" "}
              node and <strong className="text-amber-300">freeze</strong> before execution — because{" "}
              <code className="rounded bg-white/8 px-1 font-mono text-[0.7rem]">interrupt_before</code>{" "}
              is set on it.
            </p>
            <button
              onClick={startReview}
              className="mt-4 w-full rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 font-mono text-xs text-amber-200 transition hover:bg-amber-400/20"
            >
              ⏸ run graph until the interrupt →
            </button>
          </motion.div>
        ) : frozen ? (
          <motion.div
            key="reviewing"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-2xl border border-amber-400/30 bg-amber-400/[0.04] p-5"
          >
            <div className="flex items-center gap-2">
              <span className="text-amber-300">🛑</span>
              <span className="font-mono text-[0.7rem] font-semibold uppercase tracking-widest text-amber-200">
                human approval required
              </span>
            </div>
            <p className="mt-3 text-[0.82rem] leading-relaxed text-white/60">
              The graph is <strong className="text-amber-300">frozen mid-execution</strong>.
              Its state is durably checkpointed. No tool will run until a human
              decides. Choose how to resolve:
            </p>

            <div className="mt-4 rounded-lg border border-white/10 bg-ink-950/50 p-3">
              <div className="mb-1.5 font-mono text-[0.58rem] uppercase tracking-widest text-white/35">
                edit the tool args (optional)
              </div>
              <textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                rows={2}
                className="w-full resize-none rounded-md border border-white/10 bg-white/[0.02] px-3 py-2 font-mono text-[0.72rem] text-white/80 outline-none focus:border-amber-400/40"
              />
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <button
                onClick={() => decide("approved", "tool executed as-is → END")}
                className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2.5 font-mono text-[0.7rem] text-emerald-200 transition hover:bg-emerald-400/20"
              >
                ✓ approve
              </button>
              <button
                onClick={() => decide("edited", "edited args used → tool runs")}
                disabled={editValue === PROPOSED.args}
                className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2.5 font-mono text-[0.7rem] text-violet-200 transition enabled:hover:bg-violet-400/20 disabled:opacity-40"
              >
                ✎ apply edit
              </button>
              <button
                onClick={() => decide("rejected", "rejected → routed back to agent")}
                className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2.5 font-mono text-[0.7rem] text-rose-200 transition hover:bg-rose-400/20"
              >
                ✕ reject
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="resolved"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.03] p-5"
          >
            <div className="flex items-center gap-2">
              <span className="text-cyan-300">▶</span>
              <span className="font-mono text-[0.7rem] font-semibold uppercase tracking-widest text-cyan-200">
                graph resumed from checkpoint
              </span>
            </div>
            <p className="mt-3 text-[0.82rem] leading-relaxed text-white/65">
              The engine loaded <strong className="text-white/85">ckpt-N</strong> — the exact
              frozen snapshot — and continued. {resumeNote}.
              {" "}This resume was only possible because the interrupt persisted a
              checkpoint at the pause boundary.
            </p>

            <div className="mt-4 flex items-center gap-3 rounded-lg border border-white/8 bg-white/[0.02] px-4 py-3">
              <span className="text-lg">
                {stage === "approved" ? "✅" : stage === "edited" ? "📝" : "↩️"}
              </span>
              <span className="font-mono text-[0.74rem] text-white/70">
                {stage === "approved" && "execute_tool ran the original args → email sent."}
                {stage === "edited" && "execute_tool ran the EDITED args → email sent with your change."}
                {stage === "rejected" && "no tool ran → control returned to agent for a new plan."}
              </span>
            </div>

            <button
              onClick={reset}
              className="mt-4 w-full rounded-lg border border-white/8 px-4 py-2 font-mono text-[0.66rem] text-white/40 transition hover:text-white/70"
            >
              ↺ run it again
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StageChip({ stage }: { stage: Stage }) {
  const map: Record<Stage, { label: string; cls: string }> = {
    running: { label: "▶ executing", cls: "border-violet-400/30 bg-violet-400/10 text-violet-200" },
    frozen: { label: "🧊 frozen", cls: "border-amber-400/30 bg-amber-400/10 text-amber-200" },
    reviewing: { label: "🛠 reviewing", cls: "border-amber-400/30 bg-amber-400/10 text-amber-200" },
    approved: { label: "✓ resumed", cls: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" },
    rejected: { label: "✕ resumed", cls: "border-rose-400/30 bg-rose-400/10 text-rose-200" },
    edited: { label: "📝 resumed", cls: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200" },
  };
  const m = map[stage];
  return (
    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[0.6rem] ${m.cls}`}>
      {m.label}
    </span>
  );
}
