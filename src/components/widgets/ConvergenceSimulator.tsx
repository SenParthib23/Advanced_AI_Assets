"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Parallel-Branch Convergence Simulator (Phase 4 centerpiece)
   Demonstrates the commutativity / associativity invariant:
     reduce(reduce(S, Ua), Ub) == reduce(reduce(S, Ub), Ua)
   A fan-out sends work to 2 branches; the order they finish
   in must NOT change the final merged state.
   ============================================================ */

type ReducerKind = "add" | "overwrite" | "max" | "dedup";

interface ReducerMeta {
  name: string;
  cls: string;
  desc: string;
  commutative: boolean;
  associative: boolean;
}

const REDUCERS: Record<ReducerKind, ReducerMeta> = {
  add: {
    name: "operator.add",
    cls: "text-emerald-300",
    desc: "Concatenate the lists. The order of items within each branch is preserved, but the question is whether BRANCH ORDER changes the final set.",
    commutative: true,
    associative: true,
  },
  overwrite: {
    name: "last-writer-wins",
    cls: "text-amber-300",
    desc: "Whoever writes last replaces the value. The final result depends ENTIRELY on which branch finishes last — so it is NOT order-independent.",
    commutative: false,
    associative: false,
  },
  max: {
    name: "take_max",
    cls: "text-violet-300",
    desc: "Keep the numerically larger value. Max is commutative (max(a,b)=max(b,a)) and associative, so branch order never matters.",
    commutative: true,
    associative: true,
  },
  dedup: {
    name: "dedup_by_id",
    cls: "text-cyan-300",
    desc: "Append items, but skip any whose id already exists. Set-union semantics — order-independent as long as ids are unique.",
    commutative: true,
    associative: true,
  },
};

// The two branches and what they emit (numeric for max, lists for add/dedup)
type Atom = string | number;
type Cell = Atom[];

function branchValues(kind: ReducerKind): { a: Cell; b: Cell; seed: Cell } {
  if (kind === "max") {
    return { seed: [3], a: [7], b: [5] };
  }
  if (kind === "dedup") {
    return { seed: ["doc1"], a: ["doc2", "doc3"], b: ["doc3", "doc4"] };
  }
  // add / overwrite use the same lists
  return { seed: ["x"], a: ["a", "b"], b: ["c"] };
}

function applyReduce(left: Cell, right: Cell, kind: ReducerKind): Cell {
  if (kind === "add" || kind === "overwrite") {
    return [...left, ...right];
  }
  if (kind === "max") {
    const l = left.map(Number);
    const r = right.map(Number);
    return [Math.max(...l, ...r)];
  }
  // dedup — treat string ids
  const seen = new Set(left.filter((v): v is string => typeof v === "string"));
  const out: Atom[] = [...left];
  for (const v of right) {
    if (typeof v === "string" && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    } else if (typeof v !== "string") {
      out.push(v);
    }
  }
  return out;
}

function fmt(v: Cell): string {
  return `[${v.join(", ")}]`;
}

export function ConvergenceSimulator() {
  const [kind, setKind] = useState<ReducerKind>("add");
  const meta = REDUCERS[kind];
  const { seed, a, b } = branchValues(kind);

  // Order 1: a then b
  const step1a = applyReduce(seed, a, kind);
  const final1 = applyReduce(step1a, b, kind);
  // Order 2: b then a
  const step2a = applyReduce(seed, b, kind);
  const final2 = applyReduce(step2a, a, kind);

  const equal = fmt(final1) === fmt(final2);

  return (
    <div className="space-y-5">
      {/* Reducer selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
          reducer:
        </span>
        {(Object.keys(REDUCERS) as ReducerKind[]).map((k) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-[0.72rem] transition ${
              kind === k
                ? "border-white/25 bg-white/10 text-white"
                : "border-white/8 text-white/45 hover:text-white/70"
            }`}
          >
            {REDUCERS[k].name}
          </button>
        ))}
      </div>

      {/* Algebraic properties */}
      <div className="flex flex-wrap gap-2">
        <PropChip ok={meta.commutative} label="commutative" hint="max(a,b) = max(b,a)" />
        <PropChip ok={meta.associative} label="associative" hint="(a+b)+c = a+(b+c)" />
      </div>

      {/* The two merge orders */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Order A */}
        <MergeColumn
          title="Order A · branch α finishes first"
          order={[a, b]}
          labels={["Uα", "Uβ"]}
          seed={seed}
          step1={step1a}
          final={final1}
          kind={kind}
          accent="cyan"
        />
        {/* Order B */}
        <MergeColumn
          title="Order B · branch β finishes first"
          order={[b, a]}
          labels={["Uβ", "Uα"]}
          seed={seed}
          step1={step2a}
          final={final2}
          kind={kind}
          accent="violet"
        />
      </div>

      {/* Verdict */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${kind}-${equal}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className={`rounded-2xl border p-5 ${
            equal
              ? "border-emerald-400/30 bg-emerald-400/[0.05]"
              : "border-rose-400/30 bg-rose-400/[0.05]"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{equal ? "✅" : "⚠️"}</span>
            <div>
              <div className="font-mono text-sm font-semibold text-white">
                {equal ? "DETERMINISTIC — order does not matter" : "NON-DETERMINISTIC — order changes the result"}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[0.72rem]">
                <span className="text-cyan-200">{fmt(final1)}</span>
                <span className="text-white/40">{equal ? "==" : "!="}</span>
                <span className="text-violet-200">{fmt(final2)}</span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[0.82rem] leading-relaxed text-white/60">
            {meta.desc}
            {!equal &&
              " Because the result flips depending on which branch lands last, a last-writer-wins reducer on a fan-out is a recipe for flaky, hard-to-reproduce bugs. Use a commutative+associative reducer like operator.add or dedup-by-id on parallel branches."}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function PropChip({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 ${
        ok ? "border-emerald-400/25 bg-emerald-400/[0.05]" : "border-rose-400/25 bg-rose-400/[0.05]"
      }`}
      title={hint}
    >
      <span className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-400" : "bg-rose-400"}`} />
      <span className="font-mono text-[0.66rem] text-white/70">{label}</span>
      <span className="font-mono text-[0.58rem] text-white/30">{ok ? "✓ held" : "✗ violated"}</span>
    </div>
  );
}

function MergeColumn({
  title,
  labels,
  seed,
  step1,
  final,
  kind,
  accent,
}: {
  title: string;
  order: Cell[];
  labels: string[];
  seed: Cell;
  step1: Cell;
  final: Cell;
  kind: ReducerKind;
  accent: "cyan" | "violet";
}) {
  const border = accent === "cyan" ? "border-cyan-400/20" : "border-violet-400/20";
  const head = accent === "cyan" ? "text-cyan-200" : "text-violet-200";
  return (
    <div className={`rounded-2xl border ${border} bg-white/[0.015] p-4`}>
      <div className={`mb-3 font-mono text-[0.66rem] font-semibold ${head}`}>{title}</div>
      <div className="space-y-2">
        <Row label="S · seed" value={fmt(seed)} tone="dim" />
        <Row label={`reduce(S, ${labels[0]})`} value={fmt(step1)} tone="mid" accent={accent} />
        <Row label={`reduce(…, ${labels[1]})`} value={fmt(final)} tone="final" accent={accent} />
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  tone,
  accent,
}: {
  label: string;
  value: string;
  tone: "dim" | "mid" | "final";
  accent?: "cyan" | "violet";
}) {
  const cls =
    tone === "final"
      ? accent === "cyan"
        ? "border-cyan-400/30 bg-cyan-400/[0.06] text-white"
        : "border-violet-400/30 bg-violet-400/[0.06] text-white"
      : tone === "mid"
        ? "border-white/12 bg-white/[0.03] text-white/80"
        : "border-white/8 bg-white/[0.01] text-white/45";
  return (
    <motion.div layout className={`rounded-lg border px-3 py-2 ${cls}`}>
      <div className="font-mono text-[0.58rem] uppercase tracking-widest opacity-50">{label}</div>
      <div className="mt-0.5 font-mono text-[0.78rem]">{value}</div>
    </motion.div>
  );
}
