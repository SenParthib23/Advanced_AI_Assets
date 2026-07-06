"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Conditional Edge Router (Phase 3 widget #2)
   The routing function READS state and RETURNS the next node.
   Toggle what the agent emitted → watch the edge decision.
   ============================================================ */

type Choice = "tools" | "end";
type Toggle = "tool" | "none" | "maxed";

const ROUTE_CODE: Record<Toggle, string> = {
  tool: 'return "tools"',
  none: 'return END',
  maxed: 'raise RecursionError  # hard stop',
};

export function ConditionalRouter() {
  const [toggle, setToggle] = useState<Toggle>("tool");
  const choice: Choice | "crash" =
    toggle === "tool" ? "tools" : toggle === "none" ? "end" : "crash";

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      {/* Toggle controls */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/70">
        <div className="border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
          <span className="font-mono text-[0.65rem] uppercase tracking-widest text-white/40">
            inspect last agent message
          </span>
        </div>
        <div className="space-y-2 p-4">
          <p className="text-[0.8rem] leading-relaxed text-white/50">
            The routing function only knows what it can{" "}
            <em className="text-white/70">read from state</em>. Choose what the
            agent&apos;s latest message looks like:
          </p>
          {(
            [
              {
                k: "tool",
                title: "message has a tool_call",
                desc: "LLM emitted structured tool_call field → more work needed.",
                color: "emerald",
              },
              {
                k: "none",
                title: "message is a final answer",
                desc: "Plain text, no tool_call → the job is done.",
                color: "cyan",
              },
              {
                k: "maxed",
                title: "recursion limit exceeded",
                desc: "Superstep count hit the hard cap → engine aborts the cycle.",
                color: "rose",
              },
            ] as const
          ).map((opt) => {
            const active = toggle === opt.k;
            const ring = {
              emerald: "border-emerald-400/40 bg-emerald-400/[0.06]",
              cyan: "border-cyan-400/40 bg-cyan-400/[0.06]",
              rose: "border-rose-400/40 bg-rose-400/[0.06]",
            }[opt.color];
            return (
              <button
                key={opt.k}
                onClick={() => setToggle(opt.k)}
                className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                  active ? ring : "border-white/8 bg-white/[0.01] hover:bg-white/[0.03]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      active
                        ? opt.color === "emerald"
                          ? "bg-emerald-400"
                          : opt.color === "cyan"
                            ? "bg-cyan-400"
                            : "bg-rose-400"
                        : "bg-white/20"
                    }`}
                  />
                  <span className={`text-sm font-medium ${active ? "text-white" : "text-white/70"}`}>
                    {opt.title}
                  </span>
                </div>
                <p className="mt-1 pl-4 text-[0.76rem] text-white/45">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Routing code + result */}
      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-xl border border-white/10 bg-ink-950/80">
          <div className="border-b border-white/8 bg-white/[0.03] px-4 py-2 font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
            route() — the conditional edge
          </div>
          <pre className="overflow-x-auto px-4 py-4 text-[0.76rem] leading-relaxed">
            <code className="font-mono">
              <span className="text-violet-300">def</span>{" "}
              <span className="text-cyan-300">route</span>(state):
              {"\n"}
              {"    "}
              <span className="text-white/40">last = state[</span>
              <span className="text-emerald-300">"messages"</span>
              <span className="text-white/40">][-1]</span>
              {"\n"}
              <AnimatePresence mode="wait">
                <motion.div
                  key={toggle}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.25 }}
                  className="inline"
                >
                  {"    "}
                  {toggle === "tool" && (
                    <>
                      <span className="text-violet-300">if</span> last.tool_calls:
                      {"\n"}
                      {"        "}
                      <span className="text-amber-300">{ROUTE_CODE.tool}</span>
                    </>
                  )}
                  {toggle === "none" && (
                    <>
                      <span className="text-violet-300">if</span>{" "}
                      <span className="text-white/50">not</span> last.tool_calls:
                      {"\n"}
                      {"        "}
                      <span className="text-amber-300">{ROUTE_CODE.none}</span>
                    </>
                  )}
                  {toggle === "maxed" && (
                    <>
                      <span className="text-violet-300">if</span> steps &gt;= limit:
                      {"\n"}
                      {"        "}
                      <span className="text-rose-300">{ROUTE_CODE.maxed}</span>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </code>
          </pre>
        </div>

        {/* Result */}
        <AnimatePresence mode="wait">
          <motion.div
            key={choice}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.3 }}
            className={`rounded-2xl border p-5 ${
              choice === "tools"
                ? "border-emerald-400/30 bg-emerald-400/[0.06]"
                : choice === "end"
                  ? "border-cyan-400/30 bg-cyan-400/[0.06]"
                  : "border-rose-400/30 bg-rose-400/[0.06]"
            }`}
          >
            <div className="font-mono text-[0.6rem] uppercase tracking-widest text-white/40">
              next node scheduled into frontier
            </div>
            <div className="mt-2 flex items-center gap-3">
              <span className="text-2xl">
                {choice === "tools" ? "🔧" : choice === "end" ? "🏁" : "💥"}
              </span>
              <span className="font-mono text-xl text-white">
                {choice === "tools" ? "tools" : choice === "end" ? "__end__" : "RecursionError"}
              </span>
            </div>
            <p className="mt-3 text-[0.82rem] leading-relaxed text-white/60">
              {choice === "tools" &&
                "The cycle continues. tools is added to the next superstep's frontier; after it runs, control returns to agent."}
              {choice === "end" &&
                "Termination. No more work — the loop halts and the final reduced state is returned to the caller."}
              {choice === "crash" &&
                "The safety wall. The recursion limit guarantees a cyclic graph can NEVER run forever — it hits this cap and aborts rather than spinning infinitely."}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
