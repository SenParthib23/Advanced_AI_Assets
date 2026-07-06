"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   State Channel Merge Step-Through (Phase 2 widget)
   Demonstrates that a superstep reduces EACH channel
   independently using its own reducer rule.
   Sₙ = reduce(Sₙ₋₁, Uₙ)  — per channel.
   ============================================================ */

type RKind = "add" | "overwrite" | "max";
interface Chan {
  key: string;
  reducer: RKind;
}
const CHANS: Chan[] = [
  { key: "messages", reducer: "add" },
  { key: "summary", reducer: "overwrite" },
  { key: "retry_count", reducer: "max" },
];

// Scripted supersteps. Each step = { full state BEFORE, partial UPDATE }
interface Step {
  before: Record<string, string[] | number | string>;
  update: Record<string, string[] | number | string>;
  node: string;
  note: string;
}

const STEPS: Step[] = [
  {
    node: "__start__",
    note: "Initial state is injected. Only 'messages' is seeded.",
    before: { messages: ["User: What's 2 + 2?"], summary: "—", retry_count: 0 },
    update: { messages: ["Agent: let me work it out"] },
  },
  {
    node: "tools",
    note: "Tools node returns a result. 'messages' appends, 'summary' is written for the first time.",
    before: {
      messages: ["User: What's 2 + 2?", "Agent: let me work it out"],
      summary: "—",
      retry_count: 0,
    },
    update: { messages: ["Tool: result = 4"], summary: "computed 2+2 = 4" },
  },
  {
    node: "agent",
    note: "Agent finalizes. 'retry_count' uses take_max so it climbs; 'summary' is overwritten with the freshest value.",
    before: {
      messages: [
        "User: What's 2 + 2?",
        "Agent: let me work it out",
        "Tool: result = 4",
      ],
      summary: "computed 2+2 = 4",
      retry_count: 1,
    },
    update: {
      messages: ["Agent: The answer is 4"],
      summary: "finalized: answer is 4",
      retry_count: 2,
    },
  },
];

type Val = (string | number)[] | number | string;

function reduceChannel(
  before: Val,
  update: Val | undefined,
  kind: RKind,
): Val {
  if (update === undefined) return before;
  if (kind === "add") {
    const b: (string | number)[] = Array.isArray(before)
      ? before
      : [before];
    const u: (string | number)[] = Array.isArray(update) ? update : [update];
    return [...b, ...u];
  }
  if (kind === "overwrite") return update;
  // max
  const bv = typeof before === "number" ? before : Number(before) || 0;
  const uv = typeof update === "number" ? update : Number(update) || 0;
  return Math.max(bv, uv);
}

function renderVal(v: Val): string {
  if (Array.isArray(v)) return v.join(", ");
  return String(v);
}

function touched(step: Step, key: string): boolean {
  return key in step.update;
}

const reducerLabel: Record<RKind, { name: string; cls: string }> = {
  add: { name: "operator.add", cls: "text-emerald-300" },
  overwrite: { name: "last-writer-wins", cls: "text-amber-300" },
  max: { name: "take_max", cls: "text-violet-300" },
};

export function StateChannelDemo() {
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  // compute AFTER state
  const after: Record<string, Val> = {};
  CHANS.forEach((c) => {
    after[c.key] = reduceChannel(
      s.before[c.key],
      s.update[c.key],
      c.reducer,
    );
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60">
      {/* header / nav */}
      <div className="flex flex-wrap items-center gap-3 border-b border-white/8 bg-white/[0.03] px-4 py-3">
        <span className="font-mono text-[0.65rem] uppercase tracking-widest text-white/40">
          superstep {step + 1} / {STEPS.length}
        </span>
        <span className="rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[0.62rem] text-cyan-200">
          node: {s.node}
        </span>
        <div className="ml-auto flex gap-1.5">
          <button
            onClick={() => setStep((p) => Math.max(0, p - 1))}
            disabled={step === 0}
            className="rounded-lg border border-white/10 px-3 py-1.5 font-mono text-xs text-white/60 transition enabled:hover:bg-white/5 disabled:opacity-30"
          >
            ← prev
          </button>
          <button
            onClick={() => setStep((p) => Math.min(STEPS.length - 1, p + 1))}
            disabled={step === STEPS.length - 1}
            className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 font-mono text-xs text-cyan-200 transition enabled:hover:bg-cyan-400/20 disabled:opacity-30"
          >
            apply Uₙ →
          </button>
        </div>
      </div>

      <div className="p-4">
        <p className="mb-4 text-[0.8rem] leading-relaxed text-white/55">{s.note}</p>

        {/* three-column mutation matrix */}
        <div className="grid items-start gap-2 lg:grid-cols-[1fr_auto_0.8fr_auto_1fr]">
          {/* BEFORE */}
          <MatrixCol
            title="Sₙ₋₁  ·  before"
            sub="previous state"
            tone="white"
          >
            {CHANS.map((c) => (
              <ChannelRow
                key={c.key}
                chan={c}
                value={s.before[c.key]}
                touched={touched(s, c.key)}
              />
            ))}
          </MatrixCol>

          <Arrow label="+Uₙ" />

          {/* UPDATE */}
          <MatrixCol title="Uₙ  ·  partial update" sub="this node's output" tone="amber">
            {CHANS.map((c) => (
              <ChannelRow
                key={c.key}
                chan={c}
                value={
                  touched(s, c.key) ? s.update[c.key] : "— (not written)"
                }
                touched={touched(s, c.key)}
                dim={!touched(s, c.key)}
              />
            ))}
          </MatrixCol>

          <Arrow label="=" tone="cyan" />

          {/* AFTER */}
          <MatrixCol title="Sₙ  ·  after reduce" sub="fully reduced state" tone="cyan">
            <AnimatePresence mode="popLayout">
              {CHANS.map((c) => (
                <ChannelRow
                  key={c.key}
                  chan={c}
                  value={after[c.key]}
                  touched={touched(s, c.key)}
                  highlight={touched(s, c.key)}
                />
              ))}
            </AnimatePresence>
          </MatrixCol>
        </div>
      </div>
    </div>
  );
}

function MatrixCol({
  title,
  sub,
  tone,
  children,
}: {
  title: string;
  sub: string;
  tone: "white" | "amber" | "cyan";
  children: React.ReactNode;
}) {
  const border = {
    white: "border-white/10",
    amber: "border-amber-400/20",
    cyan: "border-cyan-400/25",
  }[tone];
  const titleColor = {
    white: "text-white/80",
    amber: "text-amber-200",
    cyan: "text-cyan-200",
  }[tone];
  return (
    <div className={`rounded-xl border ${border} bg-white/[0.015] p-3`}>
      <div className="mb-2 px-1">
        <div className={`font-mono text-[0.72rem] font-semibold ${titleColor}`}>
          {title}
        </div>
        <div className="font-mono text-[0.58rem] text-white/30">{sub}</div>
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function ChannelRow({
  chan,
  value,
  touched,
  dim,
  highlight,
}: {
  chan: Chan;
  value: Val;
  touched: boolean;
  dim?: boolean;
  highlight?: boolean;
}) {
  const meta = reducerLabel[chan.reducer];
  return (
    <motion.div
      layout
      initial={highlight ? { opacity: 0, y: -6 } : false}
      animate={{ opacity: dim ? 0.35 : 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`rounded-lg border px-2.5 py-2 ${
        touched
          ? "border-cyan-400/30 bg-cyan-400/[0.05]"
          : "border-white/8 bg-white/[0.01]"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[0.68rem] text-white/80">
          {chan.key}
        </span>
        <span className={`font-mono text-[0.58rem] ${meta.cls}`}>
          {meta.name}
        </span>
      </div>
      <div
        className={`mt-1 truncate font-mono text-[0.72rem] ${
          highlight ? "text-white" : "text-white/60"
        }`}
        title={renderVal(value)}
      >
        {renderVal(value)}
      </div>
    </motion.div>
  );
}

function Arrow({
  label,
  tone = "white",
}: {
  label: string;
  tone?: "white" | "cyan";
}) {
  return (
    <div className="flex flex-col items-center justify-center py-2 lg:py-8">
      <span
        className={`mb-1 font-mono text-[0.7rem] font-semibold ${
          tone === "cyan" ? "text-cyan-300" : "text-white/40"
        }`}
      >
        {label}
      </span>
      <svg
        width="22"
        height="14"
        viewBox="0 0 22 14"
        className={tone === "cyan" ? "text-cyan-400" : "text-white/30"}
      >
        <path
          d="M0 7h18M14 2l5 5-5 5"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
