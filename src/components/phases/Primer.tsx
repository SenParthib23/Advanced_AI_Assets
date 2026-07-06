"use client";

import { motion } from "framer-motion";
import {
  Reveal,
  SectionLabel,
  GlassCard,
  Badge,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Stat,
} from "@/components/ui/primitives";
import { SystemArchitectureGraph } from "@/components/graph/SystemArchitectureGraph";
import { PHASES } from "@/lib/nav";

const GLOSSARY: { term: string; def: string; tag: string }[] = [
  {
    term: "StateGraph",
    def: "A graph whose nodes exchange data through a typed, channel-addressed state object rather than by passing arguments directly.",
    tag: "core",
  },
  {
    term: "Channel / Reducer",
    def: "Each state field is a 'channel' with its own merge function (reducer) that defines how concurrent updates combine.",
    tag: "core",
  },
  {
    term: "Superstep",
    def: "One synchronized execution round (Pregel/BSP). All scheduled nodes run, then partial writes are reduced into shared state.",
    tag: "runtime",
  },
  {
    term: "Conditional Edge",
    def: "A function that reads the current state and returns the name of the next node — the mechanism that creates cycles.",
    tag: "routing",
  },
  {
    term: "Recursion Limit",
    def: "A hard cap on supersteps (default 25). The safety wall that guarantees a cyclic agent cannot run forever.",
    tag: "safety",
  },
  {
    term: "Checkpoint",
    def: "A durable snapshot of the fully-reduced state at a superstep boundary, keyed by thread_id and step number.",
    tag: "persistence",
  },
  {
    term: "Thread (thread_id)",
    def: "An isolated conversation lineage. Each thread owns its own checkpoint history, enabling per-conversation state.",
    tag: "persistence",
  },
  {
    term: "Short-Term Memory",
    def: "The within-thread working state held in checkpoints — the scratchpad the agent actually sees each turn.",
    tag: "memory",
  },
  {
    term: "Long-Term Store",
    def: "A BaseStore persisting facts across threads/sessions via namespaces and optional vector (semantic) search.",
    tag: "memory",
  },
];

const SKELETON_CODE = `from typing import TypedDict, Annotated
from operator import add
from langgraph.graph import StateGraph, START, END

class AgentState(TypedDict):
    messages: Annotated[list, add]   # channel: append, never overwrite
    loop_count: int                   # channel: last-writer-wins

graph = StateGraph(AgentState)
graph.add_node("agent", agent_node)    # state -> partial update
graph.add_node("tools", tool_node)

graph.add_edge(START, "agent")
# the conditional edge creates the CYCLE:
graph.add_conditional_edges("agent", route, {"tools": "tools", END: END})
graph.add_edge("tools", "agent")       # observe -> reason again

app = graph.compile(checkpointer=PostgresSaver(...))  # durable`;

export function Primer() {
  return (
    <div className="mx-auto max-w-6xl">
      {/* ===================== HERO ===================== */}
      <section className="relative">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="cyan">Phase 01 · Foundation</Badge>
            <Badge color="slate">Senior Depth · 15–18+ LPA</Badge>
            <Badge color="slate">Interactive</Badge>
          </div>
          <h1 className="mt-5 text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            Stateful Multi-Agent Workflows
            <span className="mt-1 block text-gradient">
              in LangGraph
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/60">
            A deeply interactive course on{" "}
            <span className="text-white/85">cyclic execution graphs</span>,{" "}
            <span className="text-white/85">state recovery</span>, and{" "}
            <span className="text-white/85">memory management</span>. We tear
            apart the engine that lets autonomous agents loop, persist, rewind,
            and resume — without ever losing their mind.
          </p>
        </motion.div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat value="12" label="Build Phases" color="cyan" />
          <Stat value="8" label="Core Concepts" color="violet" />
          <Stat value="8" label="Failure Modes" color="amber" />
          <Stat value="8+" label="Interview Qs" color="emerald" />
        </div>
      </section>

      {/* ===================== GRAPH ===================== */}
      <section className="mt-14">
        <Reveal>
          <SectionLabel index="§1.0" color="cyan">
            The System at a Glance
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            An autonomous agent is a{" "}
            <span className="text-gradient-cyan">loop, not a pipeline</span>.
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Every LangGraph agent you'll ever build maps onto this skeleton.
            Click any node to inspect its role. Watch the cyan arc — that is the{" "}
            <span className="text-cyan-300">execution cycle</span> the Router
            closes. Below it, the amber layer persists every step.
          </p>
        </Reveal>

        <div className="mt-6">
          <SystemArchitectureGraph />
        </div>
      </section>

      {/* ===================== FEYNMAN OVERVIEW ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§1.1" color="violet">
            The Whole Topic in Four Moves
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            What we are actually studying
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Before any code, let us settle the entire mental model in plain
            English — the What, the Why, the Backstory, and the How.
          </p>
        </Reveal>

        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                A <strong className="text-white/90">stateful multi-agent
                workflow</strong> in LangGraph is a{" "}
                <strong className="text-white/90">typed, cyclic state
                machine</strong> in which several LLM-driven nodes read from and
                write to a single, persistently-snapshotted state object.
                Instead of a one-shot prompt → answer pipeline, execution{" "}
                <em className="text-white/80">proceeds in loops</em>: the graph
                can route a node back to itself or to an earlier node again and
                again, until a condition finally says “stop.” Crucially, state
                is never blindly overwritten — each field is an independently{" "}
                <em className="text-white/80">merged channel</em>, and every
                loop iteration is durably checkpointed so the run can be{" "}
                <em className="text-white/80">rewound, branched, or resumed</em>{" "}
                at any prior step.
              </p>
            }
            why={
              <p>
                The entire purpose is{" "}
                <strong className="text-white/90">control and reliability</strong>.
                A hand-rolled agent loop (a naïve{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  while True
                </code>{" "}
                around an LLM call) is durable in spirit only: crash mid-run and
                everything is lost; two parallel branches racing to write the
                same variable silently clobber each other; you cannot pause for
                a human to approve a destructive tool call; you cannot ask{" "}
                “what did the agent believe at step 4?” LangGraph exists to make
                autonomous, looping agents as{" "}
                <strong className="text-white/90">durable, inspectable, and
                controllable as a database transaction</strong>. State recovery,
                deterministic replay, and human-in-the-loop approval are not
                bolted on afterwards — they fall out naturally{" "}
                <em className="text-white/80">because the engine snapshots
                every superstep by design</em>.
              </p>
            }
            backstory={
              <p>
                For a decade, “orchestration” meant{" "}
                <strong className="text-white/90">DAGs</strong> — Airflow,
                Prefect, Celery chains — where the rule was ironclad: data flows
                one direction, no cycles, finish a task and move on. That model
                is perfect for ETL but{" "}
                <strong className="text-white/90">catastrophic for agents</strong>,
                because an agent’s entire value is that it does{" "}
                <em className="text-white/80">not know in advance how many steps
                it needs</em> — it must loop: perceive, reason, act, observe,
                repeat, until the job is genuinely done. LangGraph (from the
                LangChain team, open-sourced early 2024) was built specifically
                to <strong className="text-white/90">break the no-cycles
                rule</strong>. It borrows the{" "}
                <strong className="text-white/90">Pregel “superstep” model</strong>{" "}
                from Google’s 2010 graph-processing paper: execution is chopped
                into synchronized rounds, partial writes are reduced into shared
                channels at each round boundary, and a recursion limit is the
                hard wall that stops a runaway loop. The result is the first
                widely-adopted framework where an agent is a first-class,
                durably-executed, checkpoint-able graph.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  Mechanically, you declare a{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    TypedDict
                  </code>{" "}
                  describing state, decorate fields with{" "}
                  <strong className="text-white/90">reducers</strong> (so{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    messages
                  </code>{" "}
                  appends instead of overwriting). You register{" "}
                  <strong className="text-white/90">nodes</strong> (plain
                  functions: state in → partial update out) and{" "}
                  <strong className="text-white/90">edges</strong>, including one{" "}
                  <em className="text-white/80">conditional edge</em> whose
                  function returns the next node’s name. You compile with a{" "}
                  <strong className="text-white/90">checkpointer</strong>. At
                  runtime the engine runs a superstep, reduces outputs into the
                  channel state, snapshots it under a{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    thread_id
                  </code>
                  , recomputes the frontier, and repeats until END or the
                  recursion limit.
                </p>
                <CodeBlock code={SKELETON_CODE} caption="~12 lines define a persistent, cyclic agent." />
                <MathEq
                  expr="Sₙ = reduce( Sₙ₋₁ , Uₙ )"
                  label="THE CORE UPDATE LAW"
                  plain="The new state Sₙ is produced by passing the previous state Sₙ₋₁ and this step's partial update Uₙ through the channel's merge function."
                />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== GLOSSARY ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§1.2" color="emerald">
            Shared Vocabulary
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The glossary you'll lean on
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            These nine terms recur in every phase. Pin them down now; each gets
            a dedicated deep-dive later.
          </p>
        </Reveal>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GLOSSARY.map((g, i) => (
            <Reveal key={g.term} delay={i * 0.04}>
              <GlassCard hover className="h-full p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-sm font-semibold text-cyan-200">
                    {g.term}
                  </h3>
                  <Badge color="slate">{g.tag}</Badge>
                </div>
                <p className="mt-2 text-[0.82rem] leading-relaxed text-white/55">
                  {g.def}
                </p>
              </GlassCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== ROADMAP ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§1.3" color="amber">
            The 12-Phase Build Map
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Where we are headed
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Each phase unlocks progressively. Locked modules light up as the
            build advances.
          </p>
        </Reveal>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PHASES.map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.03}>
              <div
                className={`relative h-full overflow-hidden rounded-xl border p-4 transition ${
                  p.status === "built"
                    ? "border-cyan-400/30 bg-cyan-400/[0.04]"
                    : "border-white/8 bg-white/[0.015]"
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-[0.62rem] text-white/30">
                    P{String(p.number).padStart(2, "0")}
                  </span>
                  {p.status === "built" ? (
                    <Badge color="cyan">● live</Badge>
                  ) : (
                    <span className="font-mono text-[0.6rem] text-white/25">
                      🔒 locked
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-base opacity-80">{p.icon}</span>
                  <h3
                    className={`text-sm font-medium ${
                      p.status === "built" ? "text-white" : "text-white/55"
                    }`}
                  >
                    {p.short}
                  </h3>
                </div>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-white/45">
                  {p.tagline}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== FOOTER CTA ===================== */}
      <Reveal>
        <div className="mt-16 overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.06] to-violet-500/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-cyan-300">
            ✅ Phase 01 of 12 — Foundation Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            The skeleton stands. Ready to open the engine.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 02 tears open the{" "}
            <span className="text-white/80">StateGraph &amp; channel
            abstraction</span> — the typed state and per-field merge rules that
            make everything else deterministic.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
