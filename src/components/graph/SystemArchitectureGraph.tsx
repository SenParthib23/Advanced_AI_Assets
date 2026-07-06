"use client";

import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Interactive System Architecture Graph (Phase 1 centerpiece)
   An animated SVG of a stateful cyclic LangGraph workflow:
   ENTRY → Agent → Router →{ Tools (loops back) | END }
   with a persistence & memory subsystem beneath.
   ============================================================ */

type Shape = "rect" | "diamond" | "circle" | "cylinder" | "chip";
type Accent = "cyan" | "violet" | "amber" | "emerald" | "teal";

interface GNode {
  id: string;
  x: number;
  y: number;
  shape: Shape;
  accent: Accent;
  title: string;
  subtitle: string;
  detail: string;
}

const ACCENT_HEX: Record<Accent, string> = {
  cyan: "#22d3ee",
  violet: "#a78bfa",
  amber: "#fbbf24",
  emerald: "#34d399",
  teal: "#2dd4bf",
};

const NODES: GNode[] = [
  {
    id: "start",
    x: 70,
    y: 180,
    shape: "rect",
    accent: "cyan",
    title: "User Input",
    subtitle: "START · __start__",
    detail:
      "The graph entry point. A user message is injected as the initial state update U₀ and routed into the Agent node. In LangGraph this is the implicit __start__ node created by set_entry_point or add_edge(START, ...).",
  },
  {
    id: "agent",
    x: 290,
    y: 180,
    shape: "rect",
    accent: "violet",
    title: "Agent",
    subtitle: "LLM reasoning node",
    detail:
      "The reasoning node. It reads the current state S, calls the model, and returns a partial update U (often a new message). Because the Router can send control back here, the Agent runs many times — once per loop iteration. This node is where short & long-term memory are consulted.",
  },
  {
    id: "router",
    x: 490,
    y: 180,
    shape: "diamond",
    accent: "amber",
    title: "Router",
    subtitle: "conditional edge",
    detail:
      "A conditional edge: a pure function inspects the state and returns the name of the next node — 'tools' if a tool call was emitted, '__end__' if the answer is final. This single data-driven decision is what turns a static graph into a genuine autonomous loop.",
  },
  {
    id: "tools",
    x: 700,
    y: 180,
    shape: "rect",
    accent: "emerald",
    title: "Tools",
    subtitle: "tool-calling node",
    detail:
      "Executes the requested tool(s) and appends the result as a state update. After Tools completes, control returns to the Agent — closing the cycle. This is the classic ReAct loop: Reason → Act → Observe → repeat.",
  },
  {
    id: "end",
    x: 490,
    y: 360,
    shape: "circle",
    accent: "cyan",
    title: "END",
    subtitle: "__end__ terminal",
    detail:
      "The terminal node. When the Router decides no more work is needed, execution flows here and the superstep loop halts. The final, fully-reduced state Sₙ is returned to the caller.",
  },
  {
    id: "short",
    x: 150,
    y: 470,
    shape: "chip",
    accent: "cyan",
    title: "Short-Term Memory",
    subtitle: "within-thread state",
    detail:
      "The agent's working scratchpad: the messages and variables held in the current thread's checkpoint state. It is bounded by the context window and is what the Agent actually 'sees' each turn.",
  },
  {
    id: "check",
    x: 420,
    y: 470,
    shape: "cylinder",
    accent: "amber",
    title: "Checkpointer",
    subtitle: "BaseCheckpointSaver",
    detail:
      "After every superstep, the fully-reduced state is snapshotted under a thread_id. Because every step is durable, the graph can rewind to any prior checkpoint, branch from it, and deterministically replay — the basis of resume & time-travel.",
  },
  {
    id: "long",
    x: 690,
    y: 470,
    shape: "chip",
    accent: "teal",
    title: "Long-Term Store",
    subtitle: "cross-thread · semantic",
    detail:
      "A BaseStore that persists facts across threads and sessions using namespaces and optional vector search. Where short-term memory recalls this conversation, the Store remembers the user across all conversations.",
  },
];

interface GEdge {
  id: string;
  d: string;
  kind: "flow" | "cycle" | "persist";
}

const EDGES: GEdge[] = [
  { id: "e-start", d: "M70,180 L290,180", kind: "flow" },
  { id: "e-agent", d: "M290,180 L490,180", kind: "flow" },
  { id: "e-router", d: "M490,180 L700,180", kind: "flow" },
  { id: "e-end", d: "M490,205 L490,340", kind: "flow" },
  { id: "e-cycle", d: "M700,165 C700,30 290,30 290,165", kind: "cycle" },
  { id: "e-persist", d: "M290,205 L290,470", kind: "persist" },
];

function FlowParticle({
  pathId,
  hex,
  delay,
  duration = 2.4,
  r = 3.4,
}: {
  pathId: string;
  hex: string;
  delay: number;
  duration?: number;
  r?: number;
}) {
  return (
    <circle r={r} fill={hex} opacity="0.95" style={{ filter: `drop-shadow(0 0 5px ${hex})` }}>
      <animateMotion dur={`${duration}s`} repeatCount="indefinite" begin={`${delay}s`} keyPoints="0;1" keyTimes="0;1">
        <mpath href={`#${pathId}`} />
      </animateMotion>
    </circle>
  );
}

function NodeShape({
  node,
  selected,
  onClick,
}: {
  node: GNode;
  selected: boolean;
  onClick: () => void;
}) {
  const hex = ACCENT_HEX[node.accent];
  const { x, y, shape, title, subtitle } = node;
  const active = selected;

  const common = {
    onClick,
    style: { cursor: "pointer" },
  };

  const stroke = active ? hex : `${hex}99`;
  const fill = active ? `${hex}1f` : `${hex}10`;

  let body: ReactNode = null;

  if (shape === "rect") {
    const w = node.id === "agent" ? 132 : 104;
    const h = node.id === "agent" ? 64 : 54;
    body = (
      <g {...common}>
        {active && (
          <rect
            x={x - w / 2 - 5}
            y={y - h / 2 - 5}
            width={w + 10}
            height={h + 10}
            rx={16}
            fill="none"
            stroke={hex}
            strokeOpacity={0.35}
            strokeWidth={1.5}
          >
            <animate attributeName="stroke-opacity" values="0.35;0.05;0.35" dur="2s" repeatCount="indefinite" />
          </rect>
        )}
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={13} fill={fill} stroke={stroke} strokeWidth={1.6} />
        <text x={x} y={y - 6} textAnchor="middle" fill="#fff" fontSize={node.id === "agent" ? 15 : 14} fontWeight={600}>
          {title}
        </text>
        <text x={x} y={y + 12} textAnchor="middle" fill="#ffffffaa" fontSize={10.5} fontFamily="ui-monospace, monospace">
          {subtitle}
        </text>
      </g>
    );
  } else if (shape === "diamond") {
    const s = 56;
    body = (
      <g {...common}>
        <polygon
          points={`${x},${y - s} ${x + s + 6},${y} ${x},${y + s} ${x - s - 6},${y}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
        />
        <text x={x} y={y - 4} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={600}>
          {title}
        </text>
        <text x={x} y={y + 11} textAnchor="middle" fill="#ffffffaa" fontSize={9.5} fontFamily="ui-monospace, monospace">
          {subtitle}
        </text>
      </g>
    );
  } else if (shape === "circle") {
    body = (
      <g {...common}>
        <circle cx={x} cy={y} r={30} fill={fill} stroke={stroke} strokeWidth={1.6} />
        <circle cx={x} cy={y} r={23} fill="none" stroke={stroke} strokeWidth={1.2} strokeOpacity={0.5} />
        <text x={x} y={y + 1} textAnchor="middle" fill="#fff" fontSize={12} fontWeight={700}>
          {title}
        </text>
        <text x={x} y={y + 50} textAnchor="middle" fill="#ffffff80" fontSize={10} fontFamily="ui-monospace, monospace">
          {subtitle}
        </text>
      </g>
    );
  } else if (shape === "cylinder") {
    body = (
      <g {...common}>
        <ellipse cx={x} cy={y - 20} rx={58} ry={9} fill={fill} stroke={stroke} strokeWidth={1.4} />
        <path d={`M${x - 58},${y - 20} L${x - 58},${y + 20}`} stroke={stroke} strokeWidth={1.4} fill="none" />
        <path d={`M${x + 58},${y - 20} L${x + 58},${y + 20}`} stroke={stroke} strokeWidth={1.4} fill="none" />
        <path d={`M${x - 58},${y + 20} A58,9 0 0 0 ${x + 58},${y + 20}`} fill={fill} stroke={stroke} strokeWidth={1.4} />
        <ellipse cx={x} cy={y - 20} rx={58} ry={9} fill="none" stroke={stroke} strokeWidth={1.4} />
        <text x={x} y={y - 2} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={600}>
          {title}
        </text>
        <text x={x} y={y + 14} textAnchor="middle" fill="#ffffffaa" fontSize={9.5} fontFamily="ui-monospace, monospace">
          {subtitle}
        </text>
      </g>
    );
  } else {
    // chip
    const w = 150;
    const h = 46;
    body = (
      <g {...common}>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill={fill} stroke={stroke} strokeWidth={1.4} />
        <text x={x} y={y - 5} textAnchor="middle" fill="#fff" fontSize={12.5} fontWeight={600}>
          {title}
        </text>
        <text x={x} y={y + 11} textAnchor="middle" fill="#ffffffaa" fontSize={9.5} fontFamily="ui-monospace, monospace">
          {subtitle}
        </text>
      </g>
    );
  }

  return (
    <motion.g
      whileHover={{ scale: 1.05 }}
      style={{ transformOrigin: "center", transformBox: "fill-box" }}
    >
      {body}
    </motion.g>
  );
}

export function SystemArchitectureGraph() {
  const [selected, setSelected] = useState<string>("agent");
  const node = NODES.find((n) => n.id === selected) ?? NODES[1];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
      {/* Graph */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60 grid-overlay">
        <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
            live execution graph
          </span>
        </div>

        <svg viewBox="0 0 760 560" className="block w-full" role="img" aria-label="LangGraph system architecture">
          <defs>
            <marker id="arrow-cyan" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#22d3ee" />
            </marker>
            <marker id="arrow-amber" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#fbbf24" />
            </marker>
          </defs>

          {/* persistence band */}
          <rect x="60" y="430" width="680" height="110" rx="18" fill="#fbbf24" fillOpacity="0.025" stroke="#fbbf2422" strokeDasharray="5 7" />
          <text x="76" y="424" fill="#fbbf2499" fontSize="10" fontFamily="ui-monospace, monospace" letterSpacing="2">
            PERSISTENCE &amp; MEMORY LAYER
          </text>

          {/* edges */}
          {EDGES.map((e) => {
            if (e.kind === "cycle") {
              return (
                <g key={e.id}>
                  <path id={e.id} d={e.d} fill="none" stroke="#22d3ee" strokeOpacity="0.18" strokeWidth="3.5" />
                  <path d={e.d} fill="none" stroke="#22d3ee" strokeWidth="2" className="flow-dash" />
                </g>
              );
            }
            if (e.kind === "persist") {
              return (
                <g key={e.id}>
                  <path id={e.id} d={e.d} fill="none" stroke="#fbbf24" strokeOpacity="0.4" strokeWidth="1.6" strokeDasharray="4 6" markerEnd="url(#arrow-amber)" />
                </g>
              );
            }
            return (
              <g key={e.id}>
                <path id={e.id} d={e.d} fill="none" stroke="#22d3ee" strokeOpacity="0.55" strokeWidth="1.8" markerEnd="url(#arrow-cyan)" />
              </g>
            );
          })}

          {/* flow particles */}
          <FlowParticle pathId="e-start" hex="#22d3ee" delay={0} duration={2.6} />
          <FlowParticle pathId="e-agent" hex="#a78bfa" delay={0.5} duration={2.6} />
          <FlowParticle pathId="e-router" hex="#34d399" delay={1} duration={2.6} />
          <FlowParticle pathId="e-end" hex="#22d3ee" delay={1.6} duration={2.6} />
          <FlowParticle pathId="e-cycle" hex="#67e8f9" delay={0.2} duration={3.4} r={4} />
          <FlowParticle pathId="e-cycle" hex="#67e8f9" delay={1.7} duration={3.4} r={4} />
          <FlowParticle pathId="e-persist" hex="#fbbf24" delay={0.4} duration={2.8} />

          {/* cycle label */}
          <text x="380" y="48" textAnchor="middle" fill="#67e8f9" fontSize="11" fontFamily="ui-monospace, monospace" fontWeight={600} letterSpacing="2">
            ↻ CYCLE — repeat until Router → END
          </text>

          {/* nodes */}
          {NODES.map((n) => (
            <NodeShape key={n.id} node={n} selected={selected === n.id} onClick={() => setSelected(n.id)} />
          ))}
        </svg>

        {/* legend */}
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/8 px-4 py-3">
          <Legend color="#22d3ee" label="Data flow" />
          <Legend color="#67e8f9" label="Execution cycle" dashed />
          <Legend color="#fbbf24" label="Persistence channel" dashed />
        </div>
      </div>

      {/* Detail panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={node.id}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="glass flex flex-col rounded-2xl p-5"
        >
          <div className="flex items-center gap-3">
            <span className="h-9 w-1.5 rounded-full" style={{ background: ACCENT_HEX[node.accent] }} />
            <div>
              <h3 className="text-lg font-semibold text-white">{node.title}</h3>
              <span className="font-mono text-[0.7rem] text-white/40">{node.subtitle}</span>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/70">{node.detail}</p>

          <div className="mt-auto pt-5">
            <div className="mb-2 font-mono text-[0.6rem] uppercase tracking-widest text-white/30">
              Inspect another node
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NODES.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelected(n.id)}
                  className={`rounded-md border px-2 py-1 font-mono text-[0.62rem] transition ${
                    selected === n.id
                      ? "border-white/25 bg-white/10 text-white"
                      : "border-white/8 text-white/40 hover:text-white/70"
                  }`}
                >
                  {n.id}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <svg width="26" height="6">
        <line
          x1="0"
          y1="3"
          x2="26"
          y2="3"
          stroke={color}
          strokeWidth="2.5"
          strokeDasharray={dashed ? "5 5" : undefined}
        />
      </svg>
      <span className="font-mono text-[0.62rem] text-white/45">{label}</span>
    </div>
  );
}
