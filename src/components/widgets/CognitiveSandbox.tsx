"use client";

import { useState } from "react";
import { motion } from "framer-motion";

/* ============================================================
   COGNITIVE SANDBOX (Phase 10 — the Multi-Variable Playground)
   Three live sliders adjust agent-state parameters:
     1. Max Recursion Limit (Loops Allowed)
     2. Multi-Agent Memory Window Size
     3. Context State Token Allocation
   These drive REAL-TIME computed risk & cost metrics:
     - Worst-case execution cost
     - Context overflow risk
     - Max supersteps & node executions
     - A live verdict / recommendation
   ============================================================ */

// cost model constants
const COST_PER_LLM_CALL = 0.012; // $ per agent node LLM call
const COST_PER_TOOL_CALL = 0.002; // $ per tool execution
const TOOL_CALL_PROB = 0.7; // avg probability a loop calls a tool
const AVG_TOKENS_PER_MSG = 45; // avg tokens per message in the window

interface MetricResult {
  // cost
  worstCaseCost: number;
  estCost: number;
  // risk
  overflowRisk: number; // 0-100
  loopRunawayRisk: number; // 0-100
  // exec
  maxSupersteps: number;
  maxNodeExecs: number;
  // verdict
  verdict: "danger" | "caution" | "optimal";
  headline: string;
  recommendations: string[];
}

function computeMetrics(
  recursion: number,
  windowK: number,
  tokenBudget: number,
): MetricResult {
  // The agent node runs once per superstep (in a simple ReAct loop).
  // Worst case: every superstep does an LLM call + tool call.
  const maxNodeExecs = recursion; // agent + tools alternate
  const llmCalls = recursion;
  const toolCalls = Math.round(recursion * TOOL_CALL_PROB);
  const worstCaseCost =
    llmCalls * COST_PER_LLM_CALL + toolCalls * COST_PER_TOOL_CALL;

  // Estimated (probabilistic) cost — agent terminates ~60% through on average
  const estFactor = 0.6;
  const estCost = worstCaseCost * estFactor;

  // Context overflow: window tokens vs budget
  const windowTokens = windowK * AVG_TOKENS_PER_MSG;
  const util = windowTokens / tokenBudget; // utilization ratio
  const overflowRisk = Math.min(100, Math.max(0, (util - 0.7) / 0.3) * 100);

  // Loop runaway risk: high recursion with no termination confidence
  // As recursion approaches extremes, risk climbs
  const recFactor = recursion <= 10 ? 0.1 : recursion <= 25 ? 0.4 : recursion <= 50 ? 0.75 : 1;
  const loopRunawayRisk = Math.round(recFactor * 100);

  // Verdict logic
  let verdict: MetricResult["verdict"] = "optimal";
  const recommendations: string[] = [];

  if (util > 1) {
    verdict = "danger";
    recommendations.push(
      "🚨 Window tokens exceed the budget — the model will silently truncate or crash. Reduce window size K or raise the token budget.",
    );
  } else if (util > 0.85) {
    verdict = "danger";
    recommendations.push(
      "⚠️ Utilization above 85% — dangerously close to overflow. Trim K or increase allocation.",
    );
  } else if (util > 0.7) {
    verdict = "caution";
    recommendations.push(
      "⚠️ Utilization approaching the ceiling. Monitor for overflow on longer conversations.",
    );
  }

  if (recursion > 50) {
    verdict = "danger";
    recommendations.push(
      "🚨 Recursion limit > 50 — a non-terminating cycle could run for a very long time before hitting the wall. Add a confident termination condition.",
    );
  } else if (recursion > 25) {
    if (verdict !== "danger") verdict = "caution";
    recommendations.push(
      "⚠️ Recursion limit > 25 — elevated runaway-loop risk. Ensure your conditional edge reliably reaches END.",
    );
  }

  if (worstCaseCost > 1) {
    if (verdict !== "danger") verdict = "caution";
    recommendations.push(
      "💰 Worst-case cost exceeds $1.00/run. Consider lowering recursion or caching tool results.",
    );
  }

  if (verdict === "optimal") {
    recommendations.push(
      "✅ Balanced configuration. Utilization is healthy and the recursion limit is within safe bounds.",
    );
    recommendations.push(
      "✅ Worst-case cost is modest. The agent can loop without unbounded spend.",
    );
  }

  const headline =
    verdict === "danger"
      ? "Danger zone — this config will fail in production"
      : verdict === "caution"
        ? "Caution — workable but monitor these risks"
        : "Optimal — safe and cost-efficient";

  return {
    worstCaseCost,
    estCost,
    overflowRisk,
    loopRunawayRisk,
    maxSupersteps: recursion,
    maxNodeExecs,
    verdict,
    headline,
    recommendations,
  };
}

const VERDICT_STYLE = {
  danger: {
    ring: "border-rose-400/40",
    bg: "bg-rose-400/[0.06]",
    text: "text-rose-300",
    label: "DANGER",
    icon: "🚨",
  },
  caution: {
    ring: "border-amber-400/40",
    bg: "bg-amber-400/[0.06]",
    text: "text-amber-300",
    label: "CAUTION",
    icon: "⚠️",
  },
  optimal: {
    ring: "border-emerald-400/40",
    bg: "bg-emerald-400/[0.06]",
    text: "text-emerald-300",
    label: "OPTIMAL",
    icon: "✅",
  },
};

export function CognitiveSandbox() {
  const [recursion, setRecursion] = useState(25);
  const [windowK, setWindowK] = useState(8);
  const [tokenBudget, setTokenBudget] = useState(4000);

  const m = computeMetrics(recursion, windowK, tokenBudget);
  const vs = VERDICT_STYLE[m.verdict];

  const windowTokens = windowK * AVG_TOKENS_PER_MSG;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      {/* ===== CONTROL PANEL ===== */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-ink-950/60 p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-lg">🎛️</span>
            <span className="font-mono text-[0.66rem] uppercase tracking-widest text-white/40">
              control panel
            </span>
          </div>

          {/* Slider 1: Recursion Limit */}
          <Slider
            label="Max Recursion Limit"
            sub="Loops Allowed · the recursion_limit wall"
            value={recursion}
            min={1}
            max={100}
            step={1}
            onChange={setRecursion}
            color="violet"
            display={String(recursion)}
            hint="The hard cap on supersteps. Stops infinite loops."
          />

          {/* Slider 2: Memory Window */}
          <Slider
            label="Memory Window Size (K)"
            sub="Multi-Agent Memory Window"
            value={windowK}
            min={2}
            max={30}
            step={1}
            onChange={setWindowK}
            color="cyan"
            display={String(windowK)}
            hint={`Keep last K messages in short-term memory (~${windowTokens} tokens).`}
          />

          {/* Slider 3: Token Budget */}
          <Slider
            label="Context Token Allocation"
            sub="W ≥ m + t + r"
            value={tokenBudget}
            min={1000}
            max={16000}
            step={500}
            onChange={setTokenBudget}
            color="emerald"
            display={tokenBudget.toLocaleString()}
            hint="The token budget reserved for the memory window + tools + reply."
          />
        </div>

        {/* reset presets */}
        <div className="flex flex-wrap gap-2">
          <span className="self-center font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
            presets:
          </span>
          <button
            onClick={() => {
              setRecursion(25);
              setWindowK(8);
              setTokenBudget(4000);
            }}
            className="rounded-lg border border-emerald-400/25 bg-emerald-400/5 px-3 py-1.5 font-mono text-[0.64rem] text-emerald-200/80 transition hover:bg-emerald-400/15"
          >
            balanced
          </button>
          <button
            onClick={() => {
              setRecursion(75);
              setWindowK(20);
              setTokenBudget(4000);
            }}
            className="rounded-lg border border-rose-400/25 bg-rose-400/5 px-3 py-1.5 font-mono text-[0.64rem] text-rose-200/80 transition hover:bg-rose-400/15"
          >
            dangerous
          </button>
          <button
            onClick={() => {
              setRecursion(8);
              setWindowK(4);
              setTokenBudget(8000);
            }}
            className="rounded-lg border border-cyan-400/25 bg-cyan-400/5 px-3 py-1.5 font-mono text-[0.64rem] text-cyan-200/80 transition hover:bg-cyan-400/15"
          >
            frugal
          </button>
        </div>
      </div>

      {/* ===== LIVE METRICS ===== */}
      <div className="space-y-4">
        {/* Verdict banner */}
        <motion.div
          layout
          className={`rounded-2xl border ${vs.ring} ${vs.bg} p-5`}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{vs.icon}</span>
            <div>
              <div className={`font-mono text-[0.62rem] uppercase tracking-widest ${vs.text}`}>
                {vs.label}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-white">
                {m.headline}
              </div>
            </div>
          </div>
        </motion.div>

        {/* metric grid */}
        <div className="grid grid-cols-2 gap-3">
          <MetricCard
            label="Worst-case cost"
            value={`$${m.worstCaseCost.toFixed(2)}`}
            sub="LLM + tool calls at full recursion"
            color="amber"
          />
          <MetricCard
            label="Est. cost"
            value={`$${m.estCost.toFixed(2)}`}
            sub="probabilistic (terminates ~60%)"
            color="cyan"
          />
          <MetricCard
            label="Max supersteps"
            value={String(m.maxSupersteps)}
            sub="the recursion wall"
            color="violet"
          />
          <MetricCard
            label="Max node execs"
            value={String(m.maxNodeExecs)}
            sub="agent + tools alternate"
            color="emerald"
          />
        </div>

        {/* Risk gauges */}
        <div className="grid gap-3 sm:grid-cols-2">
          <RiskGauge
            label="Context overflow risk"
            value={m.overflowRisk}
            hint={`${windowTokens} tok window / ${tokenBudget.toLocaleString()} budget`}
          />
          <RiskGauge
            label="Loop runaway risk"
            value={m.loopRunawayRisk}
            hint={`recursion=${recursion} (safe ≤ 25)`}
          />
        </div>

        {/* recommendations */}
        <div className="rounded-2xl border border-white/10 bg-ink-950/60 p-4">
          <div className="mb-2 font-mono text-[0.58rem] uppercase tracking-widest text-white/35">
            live recommendations
          </div>
          <div className="space-y-2">
            {m.recommendations.map((r, i) => (
              <motion.div
                key={r}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="text-[0.78rem] leading-relaxed text-white/65"
              >
                {r}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- sub-components ---------- */

function Slider({
  label,
  sub,
  value,
  min,
  max,
  step,
  onChange,
  color,
  display,
  hint,
}: {
  label: string;
  sub: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  color: "cyan" | "violet" | "emerald";
  display: string;
  hint: string;
}) {
  const accent = {
    cyan: "accent-cyan-400",
    violet: "accent-violet-400",
    emerald: "accent-emerald-400",
  }[color];
  const text = {
    cyan: "text-cyan-300",
    violet: "text-violet-300",
    emerald: "text-emerald-300",
  }[color];
  return (
    <div className="mb-5 last:mb-0">
      <div className="flex items-baseline justify-between">
        <div>
          <span className="text-[0.82rem] font-medium text-white">{label}</span>
          <div className="font-mono text-[0.58rem] text-white/35">{sub}</div>
        </div>
        <span className={`font-mono text-lg font-semibold ${text}`}>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`mt-2 w-full ${accent}`}
      />
      <p className="mt-1 text-[0.7rem] leading-relaxed text-white/40">{hint}</p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color: "cyan" | "violet" | "emerald" | "amber";
}) {
  const text = {
    cyan: "text-cyan-300",
    violet: "text-violet-300",
    emerald: "text-emerald-300",
    amber: "text-amber-300",
  }[color];
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
      <div className="text-[0.62rem] uppercase tracking-wider text-white/40">{label}</div>
      <div className={`mt-1 font-mono text-2xl font-semibold ${text}`}>{value}</div>
      <div className="mt-0.5 text-[0.62rem] text-white/35">{sub}</div>
    </div>
  );
}

function RiskGauge({ label, value, hint }: { label: string; value: number; hint: string }) {
  const pct = Math.round(value);
  const color =
    pct >= 70 ? "from-rose-500 to-rose-400" : pct >= 40 ? "from-amber-500 to-amber-400" : "from-emerald-500 to-emerald-400";
  const text =
    pct >= 70 ? "text-rose-300" : pct >= 40 ? "text-amber-300" : "text-emerald-300";
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
      <div className="flex items-center justify-between">
        <span className="text-[0.66rem] uppercase tracking-wider text-white/40">{label}</span>
        <span className={`font-mono text-sm font-semibold ${text}`}>{pct}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/8">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${color}`}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
      <div className="mt-1.5 font-mono text-[0.58rem] text-white/35">{hint}</div>
    </div>
  );
}
