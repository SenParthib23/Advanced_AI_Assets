"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Memory Window Visualizer (Phase 7 widget #1)
   Short-term memory = the within-thread message list, bounded
   by the context window. Slide the window size K and watch
   older messages get TRIMMED to fit the token budget.
   ============================================================ */

interface Msg {
  role: string;
  text: string;
  tokens: number;
}

// A scripted conversation that grows over many turns
const FULL_CONVO: Msg[] = [
  { role: "user", text: "I need to plan a product launch.", tokens: 8 },
  { role: "agent", text: "Great! Let's start with positioning.", tokens: 10 },
  { role: "user", text: "Our audience is mid-market dev teams.", tokens: 9 },
  { role: "agent", text: "Noted. I'll target that persona in the copy.", tokens: 11 },
  { role: "user", text: "Budget is $50k, timeline 6 weeks.", tokens: 8 },
  { role: "agent", text: "Tight but doable. Focus on 2 channels.", tokens: 10 },
  { role: "user", text: "Launch date is March 15.", tokens: 6 },
  { role: "agent", text: "Marking March 15. I'll build a countdown.", tokens: 10 },
  { role: "user", text: "Competitor X just raised Series A.", tokens: 8 },
  { role: "agent", text: "I'll factor their messaging into ours.", tokens: 10 },
  { role: "user", text: "Finalize the landing page copy.", tokens: 7 },
  { role: "agent", text: "Drafting 3 hero variants now.", tokens: 8 },
];

const RESPONSE_BUFFER = 40; // reserved tokens for the model's reply

export function MemoryWindowVisualizer() {
  const [windowK, setWindowK] = useState(8); // keep last K messages

  const visible = FULL_CONVO.slice(-windowK);
  const trimmed = FULL_CONVO.slice(0, FULL_CONVO.length - windowK);
  const usedTokens = visible.reduce((s, m) => s + m.tokens, 0) + RESPONSE_BUFFER;
  const budget = 200; // the model's context budget for this demo
  const overflow = usedTokens > budget;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      {/* Window view */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60">
        <div className="flex items-center justify-between border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
            short-term memory · messages channel
          </span>
          <span className="font-mono text-[0.6rem] text-cyan-300">
            window K = {windowK}
          </span>
        </div>

        {/* trimmed (evicted) */}
        {trimmed.length > 0 && (
          <div className="border-b border-white/8 px-4 py-2">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="text-[0.7rem]">✂️</span>
              <span className="font-mono text-[0.58rem] uppercase tracking-widest text-white/25">
                evicted · outside window
              </span>
            </div>
            <div className="space-y-1 opacity-30">
              {trimmed.map((m, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-md border border-white/8 bg-white/[0.01] px-2.5 py-1 line-through"
                >
                  <span className="font-mono text-[0.58rem] text-white/40">{m.role}</span>
                  <span className="truncate font-mono text-[0.66rem] text-white/40">
                    {m.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* visible window */}
        <div className="max-h-[280px] space-y-1.5 overflow-y-auto p-4">
          <AnimatePresence mode="popLayout">
            {visible.map((m, i) => (
              <motion.div
                key={`${m.role}-${i}-${m.text}`}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className={`rounded-lg border px-3 py-2 ${
                  m.role === "agent"
                    ? "border-violet-400/20 bg-violet-400/[0.04]"
                    : "border-cyan-400/20 bg-cyan-400/[0.04]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-[0.58rem] ${
                      m.role === "agent" ? "text-violet-300/70" : "text-cyan-300/70"
                    }`}
                  >
                    {m.role}
                  </span>
                  <span className="ml-auto font-mono text-[0.55rem] text-white/30">
                    {m.tokens} tok
                  </span>
                </div>
                <p className="mt-1 text-[0.78rem] text-white/70">{m.text}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* slider */}
        <div className="border-t border-white/8 px-4 py-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
              memory window size (K)
            </label>
            <span className="font-mono text-[0.7rem] text-white/60">
              keep last {windowK} messages
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={12}
            value={windowK}
            onChange={(e) => setWindowK(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
          <div className="mt-1 flex justify-between font-mono text-[0.55rem] text-white/25">
            <span>2 (aggressive)</span>
            <span>12 (keep everything)</span>
          </div>
        </div>
      </div>

      {/* Token budget meter */}
      <div className="flex flex-col gap-4">
        <div
          className={`rounded-2xl border p-5 transition ${
            overflow
              ? "border-rose-400/30 bg-rose-400/[0.05]"
              : "border-white/8 bg-white/[0.02]"
          }`}
        >
          <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/35">
            context token budget
          </div>
          <div className="mt-2 flex items-end gap-2">
            <motion.span
              key={usedTokens}
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className={`font-mono text-3xl font-semibold ${
                overflow ? "text-rose-300" : "text-cyan-300"
              }`}
            >
              {usedTokens}
            </motion.span>
            <span className="mb-1 text-[0.65rem] text-white/35">/ {budget} tokens</span>
          </div>

          {/* budget bar */}
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/8">
            <motion.div
              className={`h-full rounded-full ${
                overflow
                  ? "bg-gradient-to-r from-rose-500 to-rose-400"
                  : "bg-gradient-to-r from-cyan-400 to-violet-400"
              }`}
              animate={{ width: `${Math.min(100, (usedTokens / budget) * 100)}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>

          <div className="mt-2 flex justify-between font-mono text-[0.55rem] text-white/30">
            <span>messages: {usedTokens - RESPONSE_BUFFER} tok</span>
            <span>reply buffer: {RESPONSE_BUFFER} tok</span>
          </div>

          <AnimatePresence>
            {overflow && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-rose-300">⚠️</span>
                  <span className="font-mono text-[0.66rem] font-semibold text-rose-200">
                    OVERFLOW · window too large
                  </span>
                </div>
                <p className="mt-1 text-[0.74rem] leading-relaxed text-white/55">
                  The memory window ({usedTokens} tok) exceeds the context
                  budget ({budget}). Either trim K, summarize older messages,
                  or the model silently truncates — losing context.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
            <div className="font-mono text-2xl font-semibold text-emerald-300">
              {visible.length}
            </div>
            <div className="mt-1 text-[0.65rem] uppercase tracking-wider text-white/40">
              in-window
            </div>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
            <div className="font-mono text-2xl font-semibold text-amber-300">
              {trimmed.length}
            </div>
            <div className="mt-1 text-[0.65rem] uppercase tracking-wider text-white/40">
              evicted
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.02] p-4">
          <div className="flex items-center gap-2 font-mono text-[0.62rem] text-cyan-200">
            <span>📐</span>
            <span>trimming policy</span>
          </div>
          <p className="mt-1.5 font-mono text-[0.7rem] text-white/50">
            |messages′| = min(|messages|, K)
          </p>
          <p className="mt-1 text-[0.72rem] leading-relaxed text-white/45">
            After trimming, only the last K messages survive. This guarantees
            the scratchpad never exceeds its budget regardless of loop length —
            but the agent forgets early turns.
          </p>
        </div>
      </div>
    </div>
  );
}
