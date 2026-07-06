"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Multi-Agent Topology Switcher (Phase 8 centerpiece)
   Toggle between three canonical architectures:
   - SUPERVISOR: central router dispatches to workers
   - HIERARCHICAL: nested subgraphs (supervisors of supervisors)
   - SWARM: peer-to-peer handoff functions transfer control
   Each renders an animated SVG with flow particles.
   ============================================================ */

type Topology = "supervisor" | "hierarchical" | "swarm";

interface NodeSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "entry" | "supervisor" | "worker" | "sub-supervisor" | "end";
}

const NODE_STYLES: Record<
  NodeSpec["kind"],
  { fill: string; stroke: string; text: string }
> = {
  entry: { fill: "#22d3ee18", stroke: "#22d3ee", text: "#67e8f9" },
  supervisor: { fill: "#a78bfa22", stroke: "#a78bfa", text: "#c4b5fd" },
  "sub-supervisor": { fill: "#a78bfa1a", stroke: "#a78bfa", text: "#c4b5fd" },
  worker: { fill: "#34d39918", stroke: "#34d399", text: "#6ee7b7" },
  end: { fill: "#fbbf2418", stroke: "#fbbf24", text: "#fcd34d" },
};

const SUPERVISOR: { nodes: NodeSpec[]; edges: [number, number][]; title: string; desc: string } = {
  title: "Supervisor",
  desc:
    "A central router agent receives the task, decides which specialist worker can handle each sub-task, dispatches to it, then collects the result and decides the next step. All control flows through the hub — workers never talk to each other directly.",
  nodes: [
    { id: "start", label: "user", x: 300, y: 30, w: 70, h: 34, kind: "entry" },
    { id: "sup", label: "supervisor", x: 300, y: 110, w: 100, h: 44, kind: "supervisor" },
    { id: "w1", label: "researcher", x: 110, y: 230, w: 100, h: 40, kind: "worker" },
    { id: "w2", label: "coder", x: 300, y: 230, w: 80, h: 40, kind: "worker" },
    { id: "w3", label: "writer", x: 490, y: 230, w: 80, h: 40, kind: "worker" },
    { id: "end", label: "done", x: 300, y: 320, w: 60, h: 30, kind: "end" },
  ],
  edges: [
    [0, 1], // start -> sup
    [1, 2], [1, 3], [1, 4], // sup -> workers
    [2, 1], [3, 1], [4, 1], // workers -> sup (back)
    [1, 5], // sup -> end
  ],
};

const HIERARCHICAL: { nodes: NodeSpec[]; edges: [number, number][]; title: string; desc: string } = {
  title: "Hierarchical",
  desc:
    "Nested subgraphs. A top-level supervisor delegates whole sub-projects to team leads, who are themselves supervisors running their own sub-graph of workers. Control and state are scoped per layer, isolating each team's complexity.",
  nodes: [
    { id: "start", label: "user", x: 300, y: 24, w: 70, h: 32, kind: "entry" },
    { id: "root", label: "root supervisor", x: 300, y: 92, w: 130, h: 40, kind: "supervisor" },
    { id: "tl1", label: "team lead · backend", x: 150, y: 190, w: 130, h: 38, kind: "sub-supervisor" },
    { id: "tl2", label: "team lead · frontend", x: 460, y: 190, w: 130, h: 38, kind: "sub-supervisor" },
    { id: "b1", label: "db", x: 80, y: 290, w: 56, h: 32, kind: "worker" },
    { id: "b2", label: "api", x: 160, y: 290, w: 56, h: 32, kind: "worker" },
    { id: "f1", label: "ui", x: 420, y: 290, w: 56, h: 32, kind: "worker" },
    { id: "f2", label: "css", x: 500, y: 290, w: 56, h: 32, kind: "worker" },
  ],
  edges: [
    [0, 1],
    [1, 2], [1, 3],
    [2, 4], [2, 5],
    [3, 6], [3, 7],
    [4, 2], [5, 2], [6, 3], [7, 3],
    [2, 1], [3, 1],
  ],
};

const SWARM: { nodes: NodeSpec[]; edges: [number, number][]; title: string; desc: string } = {
  title: "Swarm",
  desc:
    "Peer-to-peer. There is no central router. Each agent carries a full description of when it should take over, and a handoff function transfers control — and relevant state — directly to the next agent. Agents self-organize by handing the baton.",
  nodes: [
    { id: "start", label: "user", x: 60, y: 180, w: 70, h: 34, kind: "entry" },
    { id: "a1", label: "triage", x: 200, y: 180, w: 80, h: 40, kind: "worker" },
    { id: "a2", label: "researcher", x: 360, y: 90, w: 100, h: 40, kind: "worker" },
    { id: "a3", label: "coder", x: 360, y: 270, w: 80, h: 40, kind: "worker" },
    { id: "a4", label: "reviewer", x: 520, y: 180, w: 90, h: 40, kind: "worker" },
    { id: "end", label: "done", x: 660, y: 180, w: 60, h: 30, kind: "end" },
  ],
  edges: [
    [0, 1],
    [1, 2], [1, 3], // triage hands off to researcher OR coder
    [2, 4], [3, 4], // both can hand off to reviewer
    [4, 3], // reviewer hands back to coder (loop)
    [4, 5], // reviewer -> done
  ],
};

const TOPOS: Record<Topology, typeof SUPERVISOR> = {
  supervisor: SUPERVISOR,
  hierarchical: HIERARCHICAL,
  swarm: SWARM,
};

const TRADEOFFS: Record<
  Topology,
  { coupling: string; latency: string; blast: string; best: string }
> = {
  supervisor: {
    coupling: "High — all traffic through the hub",
    latency: "Extra hop per delegation (router in the middle)",
    blast: "Medium — supervisor failure halts all",
    best: "When you need central control & clear audit trail of decisions",
  },
  hierarchical: {
    coupling: "Scoped — each team is isolated in a subgraph",
    latency: "Low per-layer, but deep chains add up",
    blast: "Lowest — a failed team lead only affects its subtree",
    best: "Large projects needing team-level isolation & composition",
  },
  swarm: {
    coupling: "Loose — agents hand off directly, no hub",
    latency: "Lowest — direct peer-to-peer transfer",
    blast: "Highest — a single bad handoff can derail the whole run",
    best: "Fluid, conversational flows with emergent specialization",
  },
};

function edgePath(from: NodeSpec, to: NodeSpec): string {
  // simple curved path between node centers
  const x1 = from.x;
  const y1 = from.y + from.h / 2;
  const x2 = to.x;
  const y2 = to.y - to.h / 2;
  const dy = Math.abs(y2 - y1);
  const offset = dy * 0.35 + 8;
  if (Math.abs(x2 - x1) < 30) {
    return `M${x1},${y1} L${x2},${y2}`;
  }
  // curved
  const cx = (x1 + x2) / 2;
  return `M${x1},${y1} C${cx},${y1 + offset} ${cx},${y2 - offset} ${x2},${y2}`;
}

export function TopologySwitcher() {
  const [topo, setTopo] = useState<Topology>("supervisor");
  const data = TOPOS[topo];
  const trade = TRADEOFFS[topo];

  return (
    <div className="space-y-5">
      {/* Topology selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
          architecture:
        </span>
        {(Object.keys(TOPOS) as Topology[]).map((t) => (
          <button
            key={t}
            onClick={() => setTopo(t)}
            className={`rounded-lg border px-4 py-2 font-mono text-[0.72rem] capitalize transition ${
              topo === t
                ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200"
                : "border-white/8 text-white/45 hover:text-white/70"
            }`}
          >
            {TOPOS[t].title}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* Graph */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60 grid-overlay">
          <div className="absolute left-4 top-4 z-10">
            <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
              {data.title} topology
            </span>
          </div>
          <AnimatePresence mode="wait">
            <motion.svg
              key={topo}
              viewBox="0 0 720 360"
              className="block w-full"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.35 }}
            >
              <defs>
                {(["cyan", "emerald", "amber"] as const).map((c) => {
                  const hex = { cyan: "#22d3ee", emerald: "#34d399", amber: "#fbbf24" }[c];
                  return (
                    <marker key={c} id={`ts-${c}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                      <path d="M0,0 L6,3 L0,6 Z" fill={hex} />
                    </marker>
                  );
                })}
              </defs>

              {/* edges */}
              {data.edges.map(([fi, ti], i) => {
                const from = data.nodes[fi];
                const to = data.nodes[ti];
                const d = edgePath(from, to);
                const isBack =
                  from.kind === "worker" || from.kind === "sub-supervisor"
                    ? to.kind === "supervisor" || to.kind === "sub-supervisor"
                    : false;
                const color = isBack ? "emerald" : from.kind === "entry" ? "cyan" : "amber";
                const hex = { cyan: "#22d3ee", emerald: "#34d399", amber: "#fbbf24" }[color];
                return (
                  <g key={i}>
                    <path id={`ts-${topo}-${i}`} d={d} fill="none" stroke={hex} strokeOpacity={isBack ? 0.18 : 0.4} strokeWidth={1.6} markerEnd={`url(#ts-${color})`} />
                    {!isBack && (
                      <circle r="2.8" fill={hex} opacity="0.9">
                        <animateMotion dur={`${2 + (i % 3) * 0.6}s`} repeatCount="indefinite" begin={`${i * 0.3}s`}>
                          <mpath href={`#ts-${topo}-${i}`} />
                        </animateMotion>
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* nodes */}
              {data.nodes.map((n) => {
                const s = NODE_STYLES[n.kind];
                return (
                  <g key={n.id}>
                    {n.kind === "supervisor" || n.kind === "sub-supervisor" ? (
                      <circle cx={n.x} cy={n.y} r="30" fill="none" stroke={s.stroke} strokeOpacity="0.25" strokeWidth="1.2">
                        <animate attributeName="r" values="26;34;26" dur="2.4s" repeatCount="indefinite" />
                      </circle>
                    ) : null}
                    <rect
                      x={n.x - n.w / 2}
                      y={n.y - n.h / 2}
                      width={n.w}
                      height={n.h}
                      rx="10"
                      fill={s.fill}
                      stroke={s.stroke}
                      strokeWidth="1.5"
                    />
                    <text x={n.x} y={n.y + 4} textAnchor="middle" fill={s.text} fontSize="10.5" fontWeight="600" fontFamily="ui-monospace, monospace">
                      {n.label}
                    </text>
                  </g>
                );
              })}

              {/* handoff annotation for swarm */}
              {topo === "swarm" && (
                <text x="440" y="170" fill="#fbbf24" fontSize="9" fontFamily="ui-monospace, monospace" opacity="0.7">
                  ↱ handoff()
                </text>
              )}
            </motion.svg>
          </AnimatePresence>

          <div className="border-t border-white/8 px-4 py-2.5">
            <p className="text-[0.78rem] leading-relaxed text-white/55">{data.desc}</p>
          </div>
        </div>

        {/* Trade-off panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={topo}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.3 }}
            className="glass flex flex-col rounded-2xl p-5"
          >
            <div className="font-mono text-[0.6rem] uppercase tracking-widest text-white/40">
              architectural trade-offs
            </div>
            <div className="mt-3 space-y-3">
              {[
                { k: "Coupling", v: trade.coupling, icon: "🔗", c: "cyan" },
                { k: "Latency", v: trade.latency, icon: "⏱", c: "amber" },
                { k: "Failure blast-radius", v: trade.blast, icon: "💥", c: "rose" },
              ].map((row) => (
                <div key={row.k} className="rounded-lg border border-white/8 bg-white/[0.02] p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[0.8rem]">{row.icon}</span>
                    <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
                      {row.k}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[0.78rem] text-white/65">{row.v}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.04] p-3">
              <div className="flex items-center gap-2">
                <span className="text-[0.8rem]">✅</span>
                <span className="font-mono text-[0.62rem] uppercase tracking-widest text-emerald-300/80">
                  best for
                </span>
              </div>
              <p className="mt-1.5 text-[0.78rem] text-white/65">{trade.best}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
