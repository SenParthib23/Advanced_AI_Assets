"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Pregel Superstep Executor (Phase 3 centerpiece)
   Visualizes the Bulk Synchronous Parallel (BSP) model:
   frontier → execute → barrier reduce → recompute frontier.
   Includes the recursion-limit countdown.
   ============================================================ */

const RECURSION_LIMIT = 6;

interface PNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

const NODES: PNode[] = [
  { id: "start", label: "__start__", x: 60, y: 130 },
  { id: "agent", label: "agent", x: 200, y: 130 },
  { id: "router", label: "router", x: 350, y: 130 },
  { id: "tools", label: "tools", x: 500, y: 60 },
  { id: "end", label: "__end__", x: 500, y: 200 },
];

// Static edges (always taken when from-node runs)
const EDGES: { from: string; to: string; d: string }[] = [
  { from: "start", to: "agent", d: "M60,130 L200,130" },
  { from: "agent", to: "router", d: "M200,130 L350,130" },
];

// The conditional edge: router -> { tools | end } depending on state
const CYCLE_EDGE = { d: "M350,115 C350,30 200,30 200,115", label: "cycle: tools → agent" };

interface Step {
  superstep: number;
  frontier: string[]; // nodes that run THIS superstep
  phase: "schedule" | "execute" | "barrier" | "done";
  edgeChoice?: "tools" | "end";
  stateNote: string;
  update: string;
  message: string;
}

const STEPS: Step[] = [
  {
    superstep: 1,
    frontier: ["start"],
    phase: "execute",
    edgeChoice: "tools",
    stateNote: "messages = [ User: best laptop? ]",
    update: "messages += [ UserMsg ]",
    message: "Superstep 1: the __start__ node runs. The user's message is injected as the initial state update.",
  },
  {
    superstep: 2,
    frontier: ["agent"],
    phase: "execute",
    edgeChoice: "tools",
    stateNote: "messages = [ …, AgentMsg(tool_call=search) ]",
    update: "messages += [ AgentMsg ]",
    message: "Superstep 2: the frontier is {agent}. It reads state, calls the LLM, and emits a tool_call. Partial update returned.",
  },
  {
    superstep: 2,
    frontier: ["agent"],
    phase: "barrier",
    edgeChoice: "tools",
    stateNote: "messages = [ …, AgentMsg(tool_call=search) ]",
    update: "reduce → messages channel appends",
    message: "BARRIER: the agent's partial update is reduced into the messages channel. The conditional edge now evaluates: a tool_call exists → route to 'tools'.",
  },
  {
    superstep: 3,
    frontier: ["tools"],
    phase: "execute",
    edgeChoice: "tools",
    stateNote: "messages = [ …, ToolMsg(result=…) ]",
    update: "messages += [ ToolMsg ]",
    message: "Superstep 3: frontier {tools}. The tool executes, returns its result. This CLOSES THE CYCLE — the static edge tools → agent re-adds agent to the frontier.",
  },
  {
    superstep: 4,
    frontier: ["agent"],
    phase: "execute",
    edgeChoice: "tools",
    stateNote: "messages = [ …, AgentMsg(tool_call=compare) ]",
    update: "messages += [ AgentMsg ]",
    message: "Superstep 4: agent runs again, now WITH the tool result in context. It emits another tool_call. The loop continues.",
  },
  {
    superstep: 4,
    frontier: ["agent"],
    phase: "barrier",
    edgeChoice: "tools",
    stateNote: "messages = [ …, AgentMsg(tool_call=compare) ]",
    update: "reduce → re-evaluate edge",
    message: "BARRIER: reduced. Conditional edge sees another tool_call → route to 'tools' again.",
  },
  {
    superstep: 5,
    frontier: ["tools"],
    phase: "execute",
    edgeChoice: "tools",
    stateNote: "messages = [ …, ToolMsg(compare=…) ]",
    update: "messages += [ ToolMsg ]",
    message: "Superstep 5: tools runs again. Cycle continues — agent will re-evaluate next.",
  },
  {
    superstep: 6,
    frontier: ["agent"],
    phase: "execute",
    edgeChoice: "end",
    stateNote: "messages = [ …, AgentMsg(final answer) ]",
    update: "messages += [ AgentMsg ]",
    message: "Superstep 6: agent runs. This time the LLM produces a FINAL answer (no tool_call). Partial update returned.",
  },
  {
    superstep: 6,
    frontier: ["agent"],
    phase: "barrier",
    edgeChoice: "end",
    stateNote: "messages = [ …, AgentMsg(final answer) ]",
    update: "reduce → re-evaluate edge",
    message: "BARRIER: reduced. Conditional edge sees NO tool_call → route to __end__. Execution will terminate.",
  },
  {
    superstep: 6,
    frontier: ["end"],
    phase: "done",
    edgeChoice: "end",
    stateNote: "✓ final state returned to caller",
    update: "terminal",
    message: "__end__ reached. The superstep loop halts. The fully-reduced final state is returned. Total supersteps used: 6 (well under the recursion limit).",
  },
];

function nodeById(id: string) {
  return NODES.find((n) => n.id === id)!;
}

export function PregelExecutor() {
  const [idx, setIdx] = useState(0);
  const step = STEPS[idx];
  const isLast = idx === STEPS.length - 1;
  const isFirst = idx === 0;

  // determine which edges are "lit" based on phase
  const litStatic = EDGES.filter((e) => {
    if (step.phase === "done") return true;
    return true; // start->agent, agent->router always drawn
  });

  // which conditional edge path is active
  const routerChoice = step.edgeChoice;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      {/* Graph canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60 grid-overlay">
        <div className="absolute left-4 top-4 z-10">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
            pregel runtime
          </span>
        </div>

        {/* Recursion limit meter */}
        <div className="absolute right-4 top-4 z-10 text-right">
          <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/35">
            recursion limit
          </div>
          <div className="mt-1 flex items-center gap-1">
            {Array.from({ length: RECURSION_LIMIT }).map((_, i) => {
              const used = i < step.superstep;
              const danger = used && i >= RECURSION_LIMIT - 2;
              return (
                <motion.span
                  key={i}
                  animate={{
                    backgroundColor: danger ? "#fb7185" : used ? "#22d3ee" : "#ffffff15",
                  }}
                  className="h-3 w-2.5 rounded-sm"
                />
              );
            })}
          </div>
          <div className="mt-1 font-mono text-[0.58rem] text-cyan-300">
            {step.superstep} / {RECURSION_LIMIT}
          </div>
        </div>

        <svg viewBox="0 0 560 260" className="block w-full">
          <defs>
            <marker id="pa-cyan" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#22d3ee" />
            </marker>
            <marker id="pa-emerald" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#34d399" />
            </marker>
            <marker id="pa-rose" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#fb7185" />
            </marker>
          </defs>

          {/* static edges */}
          {litStatic.map((e, i) => {
            const fromActive = step.frontier.includes(e.from) && step.phase === "execute";
            return (
              <g key={i}>
                <path d={e.d} fill="none" stroke="#22d3ee" strokeOpacity={fromActive ? 0.7 : 0.3} strokeWidth="1.8" markerEnd="url(#pa-cyan)" />
              </g>
            );
          })}

          {/* router -> agent (the static edge on the cycle back, drawn faint) */}
          <path d={CYCLE_EDGE.d} fill="none" stroke="#67e8f9" strokeOpacity={step.phase === "barrier" && routerChoice === "tools" ? 0.6 : 0.18} strokeWidth="2.5" className={step.frontier.includes("tools") ? "flow-dash" : ""} />

          {/* conditional edges from router */}
          {/* router -> tools */}
          <path d="M350,130 L500,60" fill="none" stroke={routerChoice === "tools" ? "#34d399" : "#ffffff18"} strokeOpacity={routerChoice === "tools" ? 0.8 : 1} strokeWidth={routerChoice === "tools" ? 2.2 : 1.4} markerEnd="url(#pa-emerald)" />
          <text x="430" y="84" fill={routerChoice === "tools" ? "#34d399" : "#ffffff30"} fontSize="9" fontFamily="ui-monospace, monospace">tools</text>
          {/* router -> end */}
          <path d="M350,130 L500,200" fill="none" stroke={routerChoice === "end" ? "#fb7185" : "#ffffff18"} strokeOpacity={routerChoice === "end" ? 0.8 : 1} strokeWidth={routerChoice === "end" ? 2.2 : 1.4} markerEnd="url(#pa-rose)" />
          <text x="430" y="186" fill={routerChoice === "end" ? "#fb7185" : "#ffffff30"} fontSize="9" fontFamily="ui-monospace, monospace">end</text>

          {/* nodes */}
          {NODES.map((n) => {
            const inFrontier = step.frontier.includes(n.id);
            const isActive = inFrontier && step.phase === "execute";
            const isEnd = n.id === "end" && step.phase === "done";
            const color = isEnd ? "#34d399" : isActive ? "#a78bfa" : inFrontier ? "#22d3ee" : "#ffffff";
            const op = inFrontier || isEnd ? 1 : 0.5;
            const w = n.id === "agent" ? 90 : 76;
            const h = n.id === "agent" ? 50 : 44;
            return (
              <g key={n.id} style={{ opacity: op }}>
                {(isActive || isEnd) && (
                  <circle cx={n.x} cy={n.y} r="34" fill="none" stroke={color} strokeOpacity="0.4" strokeWidth="1.5">
                    <animate attributeName="r" values="30;40;30" dur="1.4s" repeatCount="indefinite" />
                    <animate attributeName="stroke-opacity" values="0.4;0.05;0.4" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                )}
                <rect x={n.x - w / 2} y={n.y - h / 2} width={w} height={h} rx="10" fill={`${color}1a`} stroke={color} strokeWidth={inFrontier || isEnd ? 1.8 : 1.2} />
                <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#fff" fontSize="11" fontWeight={600} fontFamily="ui-monospace, monospace">
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* phase chips */}
        <div className="flex flex-wrap gap-2 border-t border-white/8 px-4 py-3">
          {(["schedule", "execute", "barrier"] as const).map((p) => {
            const active = step.phase === p || (p === "execute" && step.phase === "done");
            return (
              <div
                key={p}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.6rem] ${
                  active ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200" : "border-white/8 text-white/30"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-cyan-400" : "bg-white/20"}`} />
                {p}
              </div>
            );
          })}
          {step.phase === "done" && (
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1 font-mono text-[0.6rem] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> terminate
            </div>
          )}
        </div>
      </div>

      {/* Control + explanation */}
      <div className="flex flex-col gap-4">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
              superstep
            </span>
            <span className="rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[0.62rem] text-cyan-200">
              {step.superstep}
            </span>
            <span className="ml-auto rounded-md border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 font-mono text-[0.62rem] text-violet-200 capitalize">
              {step.phase}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-white/70">{step.message}</p>

          <div className="mt-4 space-y-2">
            <div className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
              <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
                frontier (nodes running)
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {step.frontier.map((f) => (
                  <span key={f} className="rounded-md border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 font-mono text-[0.66rem] text-violet-200">
                    {f}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
              <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
                state update
              </div>
              <div className="mt-1 font-mono text-[0.7rem] text-emerald-200">{step.update}</div>
            </div>
            <div className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
              <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
                reduced state
              </div>
              <div className="mt-1 font-mono text-[0.7rem] text-cyan-100/80">{step.stateNote}</div>
            </div>
          </div>
        </div>

        {/* playback */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIdx((p) => Math.max(0, p - 1))}
            disabled={isFirst}
            className="rounded-lg border border-white/10 px-4 py-2 font-mono text-xs text-white/60 transition enabled:hover:bg-white/5 disabled:opacity-30"
          >
            ◀ back
          </button>
          <button
            onClick={() => setIdx((p) => Math.min(STEPS.length - 1, p + 1))}
            disabled={isLast}
            className="flex-1 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 font-mono text-xs text-cyan-200 transition enabled:hover:bg-cyan-400/20 disabled:opacity-30"
          >
            {step.phase === "barrier" ? "advance frontier ▶" : "next superstep ▶▶"}
          </button>
        </div>
        <button
          onClick={() => setIdx(0)}
          className="rounded-lg border border-white/8 px-4 py-1.5 text-center font-mono text-[0.62rem] text-white/40 transition hover:text-white/70"
        >
          ↺ reset
        </button>
      </div>
    </div>
  );
}
