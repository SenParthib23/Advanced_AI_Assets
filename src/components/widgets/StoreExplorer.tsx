"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Long-Term Store Explorer (Phase 7 widget #2)
   A BaseStore persists facts across threads/sessions using
   NAMESPACE prefixes and optional vector (semantic) search.
   Users query the store and see ranked results.
   ============================================================ */

interface Memory {
  id: string;
  namespace: string[];
  key: string;
  value: string;
  vector: number[]; // 2D for visualization
  sim?: number;
}

const STORE: Memory[] = [
  {
    id: "m1",
    namespace: ["user", "alice", "preferences"],
    key: "dietary",
    value: "Alice is vegetarian and allergic to shellfish.",
    vector: [0.9, 0.2],
  },
  {
    id: "m2",
    namespace: ["user", "alice", "preferences"],
    key: "timezone",
    value: "Alice lives in Tokyo (JST, UTC+9).",
    vector: [0.3, 0.85],
  },
  {
    id: "m3",
    namespace: ["user", "alice", "projects"],
    key: "langgraph_app",
    value: "Alice is building a multi-agent app with LangGraph.",
    vector: [0.75, 0.6],
  },
  {
    id: "m4",
    namespace: ["org", "acme", "policy"],
    key: "refund",
    value: "Refunds over $1000 require manager approval.",
    vector: [0.15, 0.4],
  },
  {
    id: "m5",
    namespace: ["user", "bob", "preferences"],
    key: "dietary",
    value: "Bob loves spicy food and hates cilantro.",
    vector: [0.88, 0.25],
  },
  {
    id: "m6",
    namespace: ["user", "alice", "preferences"],
    key: "vacation",
    value: "Alice will be on vacation from March 20-30.",
    vector: [0.4, 0.78],
  },
];

const QUERIES = [
  { label: "what does alice eat?", q: [0.92, 0.22], ns: ["user", "alice"] },
  { label: "where does alice live?", q: [0.3, 0.9], ns: ["user", "alice"] },
  { label: "what is alice building?", q: [0.78, 0.62], ns: ["user", "alice"] },
];

function cosine(a: number[], b: number[]): number {
  const dot = a[0] * b[0] + a[1] * b[1];
  const mag = Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]) || 1;
  return dot / mag;
}

export function StoreExplorer() {
  const [sel, setSel] = useState(0);
  const query = QUERIES[sel];

  const ranked = STORE.map((m) => {
    const inNs = query.ns.every((seg, i) => m.namespace[i] === seg);
    const baseSim = cosine(query.q, m.vector);
    return {
      ...m,
      sim: inNs ? baseSim : baseSim * 0.4, // namespace scoping boosts matches
      scoped: inNs,
    };
  })
    .filter((m) => m.sim > 0.3)
    .sort((a, b) => b.sim - a.sim);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      {/* Vector space viz */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60">
        <div className="border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
            semantic space · 2D projection
          </span>
        </div>

        <svg viewBox="0 0 320 300" className="block w-full">
          {/* axes */}
          <line x1="40" y1="260" x2="300" y2="260" stroke="#ffffff15" />
          <line x1="40" y1="20" x2="40" y2="260" stroke="#ffffff15" />
          <text x="300" y="276" fill="#ffffff30" fontSize="9" fontFamily="ui-monospace, monospace">dim 1</text>
          <text x="10" y="26" fill="#ffffff30" fontSize="9" fontFamily="ui-monospace, monospace">dim 2</text>

          {/* grid */}
          {[0.25, 0.5, 0.75].map((g) => (
            <g key={g}>
              <line x1={40 + g * 260} y1="20" x2={40 + g * 260} y2="260" stroke="#ffffff08" />
              <line x1="40" y1={260 - g * 240} x2="300" y2={260 - g * 240} stroke="#ffffff08" />
            </g>
          ))}

          {/* memories */}
          {ranked.map((m) => {
            const cx = 40 + m.vector[0] * 260;
            const cy = 260 - m.vector[1] * 240;
            const top = m.sim >= 0.85;
            return (
              <motion.g key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={top ? 6 : 4}
                  fill={top ? "#34d399" : m.scoped ? "#22d3ee" : "#ffffff30"}
                  fillOpacity={top ? 0.9 : 0.5}
                  className={top ? "" : ""}
                />
                <text x={cx + 8} y={cy + 3} fill={top ? "#34d399" : "#ffffff50"} fontSize="8" fontFamily="ui-monospace, monospace">
                  {m.key}
                </text>
              </motion.g>
            );
          })}

          {/* query point */}
          <motion.g
            key={sel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <line
              x1={40 + query.q[0] * 260}
              y1={260 - query.q[1] * 240}
              x2={40 + (ranked[0]?.vector[0] ?? query.q[0]) * 260}
              y2={260 - (ranked[0]?.vector[1] ?? query.q[1]) * 240}
              stroke="#fbbf24"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle cx={40 + query.q[0] * 260} cy={260 - query.q[1] * 240} r="7" fill="none" stroke="#fbbf24" strokeWidth="2" />
            <text x={40 + query.q[0] * 260 + 10} y={260 - query.q[1] * 240 - 6} fill="#fbbf24" fontSize="9" fontWeight="600" fontFamily="ui-monospace, monospace">
              query
            </text>
          </motion.g>
        </svg>

        {/* query selector */}
        <div className="flex flex-wrap gap-2 border-t border-white/8 px-4 py-3">
          {QUERIES.map((q, i) => (
            <button
              key={i}
              onClick={() => setSel(i)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-[0.66rem] transition ${
                sel === i
                  ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                  : "border-white/8 text-white/45 hover:text-white/70"
              }`}
            >
              "{q.label}"
            </button>
          ))}
        </div>
      </div>

      {/* Ranked results */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60">
        <div className="flex items-center justify-between border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
            store.search() · ranked by similarity
          </span>
          <span className="font-mono text-[0.6rem] text-emerald-300">
            {ranked.length} hits
          </span>
        </div>

        <div className="space-y-2 p-4">
          <AnimatePresence mode="popLayout">
            {ranked.map((m, i) => (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`rounded-xl border p-3 ${
                  i === 0
                    ? "border-emerald-400/30 bg-emerald-400/[0.05]"
                    : m.scoped
                      ? "border-cyan-400/20 bg-cyan-400/[0.03]"
                      : "border-white/8 bg-white/[0.015]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[0.6rem] text-white/30">#{i + 1}</span>
                  <span className="font-mono text-[0.66rem] text-white/70">{m.key}</span>
                  {i === 0 && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[0.54rem] text-emerald-200">
                      top match
                    </span>
                  )}
                  {!m.scoped && (
                    <span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[0.54rem] text-white/40">
                      out-of-namespace
                    </span>
                  )}
                  <span className="ml-auto font-mono text-[0.6rem] text-emerald-300">
                    sim {(m.sim * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="mt-1.5 text-[0.78rem] text-white/65">{m.value}</p>
                <div className="mt-1.5 font-mono text-[0.56rem] text-white/30">
                  namespace: ({m.namespace.join(", ")})
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="border-t border-white/8 px-4 py-3">
          <p className="text-[0.72rem] leading-relaxed text-white/45">
            <span className="text-amber-300">namespace scoping</span> multiplies
            out-of-namespace similarity by 0.4 — memories under{" "}
            <code className="font-mono text-[0.68rem]">(user, alice)</code> rank
            higher for Alice&apos;s query than Bob&apos;s or org policies. This is
            how the store prevents cross-user leakage while still doing semantic
            recall.
          </p>
        </div>
      </div>
    </div>
  );
}
