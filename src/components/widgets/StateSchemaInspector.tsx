"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SectionLabel } from "@/components/ui/primitives";

/* ============================================================
   State Schema Inspector (Phase 2 widget)
   Each state field is a "channel" with its own reducer.
   Click a field to inspect how its channel merges updates.
   ============================================================ */

type ReducerKind = "ADD" | "OVERWRITE" | "CUSTOM";

interface Field {
  name: string;
  type: string;
  reducer: ReducerKind;
  reducerExpr: string;
  annotate: string;
  desc: string;
  mergeBefore: string;
  mergeUpdate: string;
  mergeAfter: string;
  example: string;
}

const FIELDS: Field[] = [
  {
    name: "messages",
    type: "Annotated[list, add]",
    reducer: "ADD",
    reducerExpr: "operator.add",
    annotate: "Annotated[list, add]",
    desc: "The conversation log. Marked with operator.add, so every node's new message is APPENDED to the existing list — never overwritten. This is why two parallel tool nodes can both contribute a message without destroying each other's work.",
    mergeBefore: "[ UserMsg ]",
    mergeUpdate: "[ AgentMsg ]",
    mergeAfter: "[ UserMsg, AgentMsg ]",
    example: "operator.add  →  old + new  →  list grows each superstep",
  },
  {
    name: "documents",
    type: "Annotated[list, add]",
    reducer: "ADD",
    reducerExpr: "operator.add",
    annotate: "Annotated[list, add]",
    desc: "Retrieved context chunks. Also an accumulator — every retrieval node adds findings to a shared, ever-growing pool. Because the reducer is commutative, the order two retrievers finish in cannot change the final set.",
    mergeBefore: "[ doc_1 ]",
    mergeUpdate: "[ doc_2, doc_3 ]",
    mergeAfter: "[ doc_1, doc_2, doc_3 ]",
    example: "accumulator channel — monotonically grows",
  },
  {
    name: "summary",
    type: "str",
    reducer: "OVERWRITE",
    reducerExpr: "(default) last-writer-wins",
    annotate: "str  # no reducer",
    desc: "A running summary string. With NO reducer annotation, LangGraph uses the default last-writer-wins channel: whichever node writes last simply replaces the old value. Correct here — a fresh summary supersedes a stale one.",
    mergeBefore: '"Draft v1"',
    mergeUpdate: '"Draft v2"',
    mergeAfter: '"Draft v2"',
    example: "default channel — last write replaces the prior value",
  },
  {
    name: "tool_calls",
    type: "Annotated[list, add]",
    reducer: "ADD",
    reducerExpr: "operator.add",
    annotate: "Annotated[list, add]",
    desc: "Structured tool-call requests emitted by the LLM. Appended so the history of requested actions is preserved across the loop — essential for the Router to reason about what has already been attempted.",
    mergeBefore: "[ search() ]",
    mergeUpdate: "[ calc() ]",
    mergeAfter: "[ search(), calc() ]",
    example: "append channel — preserves the full action history",
  },
  {
    name: "retry_count",
    type: "int",
    reducer: "CUSTOM",
    reducerExpr: "max(prev, next)",
    annotate: "Annotated[int, take_max]",
    desc: "A custom-reducer channel. Instead of naive last-writer-wins or blind addition, we register a reducer that takes the MAX of old and new. Guarantees a retried counter never accidentally 'goes backwards' when two branches report different counts.",
    mergeBefore: "3",
    mergeUpdate: "5",
    mergeAfter: "5",
    example: "custom reducer — take_max(3, 5) = 5, monotonic & safe",
  },
];

const REDUCER_META: Record<
  ReducerKind,
  { color: string; chip: string; dot: string }
> = {
  ADD: {
    color: "text-emerald-300",
    chip: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-400",
  },
  OVERWRITE: {
    color: "text-amber-300",
    chip: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
  CUSTOM: {
    color: "text-violet-300",
    chip: "border-violet-400/30 bg-violet-400/10 text-violet-200",
    dot: "bg-violet-400",
  },
};

export function StateSchemaInspector() {
  const [sel, setSel] = useState(0);
  const f = FIELDS[sel];
  const meta = REDUCER_META[f.reducer];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
      {/* The TypedDict "source" */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/70">
        <div className="border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
          <span className="font-mono text-[0.65rem] uppercase tracking-widest text-white/40">
            state.py · schema definition
          </span>
        </div>
        <div className="space-y-0.5 p-4 font-mono text-[0.78rem] leading-relaxed">
          <div className="text-violet-300">
            class <span className="text-white">AgentState</span>(
            <span className="text-cyan-300">TypedDict</span>):
          </div>
          <div className="ml-2 text-white/25">{"# ↑ a TypedDict, NOT a flat dict"}</div>
          {FIELDS.map((field, i) => {
            const m = REDUCER_META[field.reducer];
            const active = i === sel;
            return (
              <button
                key={field.name}
                onClick={() => setSel(i)}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition ${
                  active ? "bg-white/[0.08]" : "hover:bg-white/[0.03]"
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${m.dot} ${active ? "ring-2 ring-white/20" : ""}`}
                />
                <span className={active ? "text-white" : "text-white/70"}>
                  {field.name}
                </span>
                <span className="text-white/25">:</span>
                <span className={`${m.color} truncate text-[0.74rem]`}>
                  {field.annotate}
                </span>
              </button>
            );
          })}
          <div className="mt-2 ml-2 text-white/25">
            {"# 5 independent channels, 5 independent merge rules"}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-white/8 px-4 py-3">
          {(["ADD", "OVERWRITE", "CUSTOM"] as ReducerKind[]).map((k) => (
            <span
              key={k}
              className={`rounded-full border px-2 py-0.5 font-mono text-[0.6rem] ${REDUCER_META[k].chip}`}
            >
              {k}
            </span>
          ))}
        </div>
      </div>

      {/* Detail */}
      <AnimatePresence mode="wait">
        <motion.div
          key={f.name}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="glass flex flex-col rounded-2xl p-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SectionLabel color={f.reducer === "ADD" ? "emerald" : f.reducer === "OVERWRITE" ? "amber" : "violet"}>
                channel
              </SectionLabel>
            </div>
            <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[0.62rem] ${meta.chip}`}>
              {f.reducer} reducer
            </span>
          </div>

          <h3 className="mt-3 font-mono text-xl text-white">
            {f.name}
            <span className="ml-2 text-sm text-white/40">: {f.type}</span>
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-white/70">{f.desc}</p>

          {/* merge visualization */}
          <div className="mt-5">
            <div className="mb-2 font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
              how this channel merges an update
            </div>
            <div className="flex items-center gap-2 font-mono text-[0.72rem]">
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-white/70">
                {f.mergeBefore}
              </div>
              <span className="text-white/30">+U</span>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-white/70">
                {f.mergeUpdate}
              </div>
              <span className="text-white/30">→</span>
              <motion.div
                key={f.mergeAfter}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`rounded-lg border px-3 py-2 ${meta.chip}`}
              >
                {f.mergeAfter}
              </motion.div>
            </div>
            <p className="mt-3 font-mono text-[0.68rem] text-white/40">{f.example}</p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
