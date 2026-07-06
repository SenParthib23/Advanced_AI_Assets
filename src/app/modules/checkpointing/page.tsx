import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { CheckpointTimeline } from "@/components/widgets/CheckpointTimeline";

const CHECKPOINTER_CODE = `from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.graph import StateGraph, START, END

graph = StateGraph(AgentState)
# ... add nodes & edges ...

# Compile WITH a checkpointer. This is the one-line switch that
# turns a volatile graph into a durable, recoverable one.
app = graph.compile(checkpointer=PostgresSaver(conn=pool))

# Every invoke MUST pass a thread_id — the conversation lineage.
config = {"configurable": {"thread_id": "thread-1"}}

# Run 1: executes, snapshotting after EVERY superstep.
result = app.invoke({"messages": [user_msg]}, config)

# Later — possibly days later — resume the SAME thread.
# The checkpointer loads ckpt-N and continues as if nothing paused.
result2 = app.invoke({"messages": [followup]}, config)`;

const REPLAY_CODE = `# TIME-TRAVEL: rewind to an earlier checkpoint and branch.

# 1. Fetch the thread's full checkpoint history.
history = list(app.get_state_history(config))

# 2. Pick an earlier snapshot (e.g. step 4, before the hotel search).
target = [h for h in history if h.values["step"] == 4][0]

# 3. Branch a NEW thread from that checkpoint's config.
branch_config = {
    "configurable": {
        "thread_id": "thread-2",          # new lineage
        "checkpoint_id": target.config    # fork from ckpt-4
    }
}

# 4. Inject a DIFFERENT input. Execution resumes from ckpt-4,
#    replaying forward on a divergent path.
app.invoke({"messages": [{"role": "user", "content": "prefer a ryokan"}]},
           branch_config)`;

const BACKENDS = [
  {
    name: "MemorySaver",
    tag: "dev",
    cls: "In-memory dict",
    persist: "❌ lost on restart",
    scale: "single process",
    note: "The zero-dependency default for local dev and tests. Snapshots live in a Python dict — instant, but gone the moment the process dies. Never ship to production.",
    color: "slate" as const,
  },
  {
    name: "SqliteSaver",
    tag: "local",
    cls: "SQLite file",
    persist: "✅ durable file",
    scale: "single machine",
    note: "Persists to a local .sqlite file. Great for single-host prototypes and notebooks where you want state to survive a restart without standing up a server.",
    color: "cyan" as const,
  },
  {
    name: "PostgresSaver",
    tag: "prod",
    cls: "PostgreSQL + asyncpg",
    persist: "✅ ACID durable",
    scale: "clustered",
    note: "The production standard. Uses a connection pool (asyncpg), gives you ACID guarantees, backups, and concurrent thread access. The backbone of LangGraph Platform itself.",
    color: "emerald" as const,
  },
  {
    name: "RedisSaver",
    tag: "prod",
    cls: "Redis",
    persist: "✅ fast / TTL",
    scale: "clustered",
    note: "For low-latency resume where sub-millisecond checkpoint loads matter. Supports TTL-based expiry so old threads auto-evict — useful for ephemeral, high-volume chat.",
    color: "amber" as const,
  },
];

export default function CheckpointingPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={5}
        icon="⏪"
        title="Checkpointing & State Recovery /"
        highlight="Time-Travel"
        intro={
          <>
            Every superstep is durably snapshotted. This single mechanism is what
            lets a graph <span className="text-white/85">resume, rewind, branch,
            and replay</span> — the foundation of debugging, audits, and
            human-in-the-loop control.
          </>
        }
        badges={[
          { label: "BaseCheckpointSaver", color: "amber" },
          { label: "Threads", color: "cyan" },
          { label: "Deterministic Replay", color: "emerald" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§5.0" color="violet">
            Durability
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            After every superstep, the state is frozen to disk
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                A <strong className="text-white/90">checkpoint</strong> is a
                complete, serialized snapshot of the fully-reduced graph state,
                captured automatically at every superstep boundary (the barrier
                from Phase 3). The component responsible is a{" "}
                <strong className="text-white/90">BaseCheckpointSaver</strong> —
                a pluggable backend you pass to{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  graph.compile(checkpointer=…)
                </code>
                . Each checkpoint is stored under a{" "}
                <strong className="text-white/90">thread_id</strong>, which is
                the key for an isolated conversation lineage. So a thread is
                really just{" "}
                <em>an ordered list of durable snapshots</em> — one per
                superstep — and the checkpointer is the database that holds
                them. With this in place, the graph&apos;s state is no longer
                volatile RAM; it is a versioned, addressable, permanent record.
              </p>
            }
            why={
              <p>
                Three reasons, each load-bearing. <strong>First, recovery:</strong>{" "}
                if the process crashes mid-run, or you simply want to continue a
                conversation tomorrow, the checkpointer lets the graph resume
                from the last snapshot — no lost work, no re-prompting the LLM.
                <strong> Second, time-travel:</strong> because the entire history
                is a list of snapshots, you can{" "}
                <em>rewind to any prior step</em>, inspect what the agent
                believed at that moment, branch a new timeline from it, or
                deterministically replay forward — invaluable for debugging a
                hallucination or auditing a decision. <strong>Third,
                pause/resume:</strong> a checkpoint is what lets the graph freeze
                mid-execution for human approval (Phase 6), persist its frozen
                state, and then resume from that exact frozen point later. None
                of this is bolted on afterwards — it all falls out{" "}
                <em>because the engine snapshots every superstep by design</em>.
                That is the deep architectural payoff of the Pregel barrier.
              </p>
            }
            backstory={
              <p>
                Durable execution is an old idea under a new name. Workflow
                engines like <strong className="text-white/90">Temporal</strong>,
                <strong className="text-white/90"> Cadence</strong>, and{" "}
                <strong className="text-white/90">AWS Step Functions</strong>{" "}
                built entire companies on event-sourced replay: every step is
                logged, so a crashed workflow is restored by replaying its
                history. Databases did the same with the{" "}
                <strong className="text-white/90">write-ahead log (WAL)</strong>{" "}
                — PostgreSQL&apos;s WAL is literally a checkpoint stream that
                enables crash recovery and point-in-time restore. LangGraph
                unifies these traditions: its checkpointer is the agent&apos;s
                WAL. Each snapshot is an immutable event in the thread&apos;s
                history, the thread_id is the log stream, and replay is the
                mechanism. The breakthrough insight was that{" "}
                <em>because the superstep barrier already produces a clean,
                fully-reduced state, persisting it is almost free</em> — the
                engine was already computing the exact thing you want to save.
                That is why checkpointing in LangGraph feels like flipping a
                switch rather than architecting a feature.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  Practically: compile your graph with a checkpointer (one line),
                  then always invoke with a{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    thread_id
                  </code>{" "}
                  in the config. The engine snapshots after each superstep. To
                  time-travel, call{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    get_state_history(config)
                  </code>{" "}
                  to fetch the snapshot list, pick a past checkpoint, and invoke
                  with a{" "}
                  <em>new</em> thread_id plus that checkpoint&apos;s id — the
                  graph forks from that point and replays forward. Swap the
                  backend by changing one constructor:{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    MemorySaver
                  </code>{" "}
                  for dev,{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    PostgresSaver
                  </code>{" "}
                  for prod.
                </p>
                <CodeBlock code={CHECKPOINTER_CODE} caption="One line (the checkpointer arg) makes a graph durable & resumable." />
                <MathEq
                  expr="Storage(T) = Σ |Sₜ| = O( T · |S| )"
                  label="CHECKPOINT GROWTH"
                  color="amber"
                  plain="Total storage cost grows as the number of checkpoints T times the serialized size of each state |S|. To bound it, prune to the last k snapshots → O(k·|S|). Unbounded, a long thread's history can grow large."
                />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET: TIMELINE ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§5.1" color="cyan">
            Interactive · The Checkpoint Timeline
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Scrub, rewind, and branch a real thread
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            This is a{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              thread-1
            </code>{" "}
            with six checkpoints. Click any{" "}
            <span className="text-cyan-300">checkpoint</span> to inspect its
            frozen state. Hit{" "}
            <span className="text-amber-300">⎇ branch from ckpt-4</span> to fork
            a divergent{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              thread-2
            </code>{" "}
            that resumes from a past snapshot — the same input, a different path,
            replayed deterministically.
          </p>
        </Reveal>
        <div className="mt-6">
          <CheckpointTimeline />
        </div>
      </section>

      {/* ===================== BACKENDS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§5.2" color="violet">
            The Checkpointer Backends
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Four savers, one interface
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Every backend implements the same{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              BaseCheckpointSaver
            </code>{" "}
            contract —{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              put
            </code>{" "}
            (snapshot a state),{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              get
            </code>{" "}
            (load latest),{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              list
            </code>{" "}
            (history). You swap durability and scale by changing one constructor.
          </p>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {BACKENDS.map((b, i) => (
            <Reveal key={b.name} delay={i * 0.04}>
              <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-sm font-semibold text-white">
                    {b.name}
                  </h3>
                  <Badge color={b.color}>{b.tag}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 font-mono text-[0.66rem]">
                  <span className="rounded border border-white/10 bg-white/[0.02] px-1.5 py-0.5 text-white/55">
                    {b.cls}
                  </span>
                  <span className="rounded border border-white/10 bg-white/[0.02] px-1.5 py-0.5 text-white/55">
                    {b.persist}
                  </span>
                  <span className="rounded border border-white/10 bg-white/[0.02] px-1.5 py-0.5 text-white/55">
                    {b.scale}
                  </span>
                </div>
                <p className="mt-3 text-[0.8rem] leading-relaxed text-white/55">
                  {b.note}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== REPLAY CODE ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§5.3" color="amber">
            The Time-Travel Primitive
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Rewind + branch in four lines
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            This is the exact pattern behind{" "}
            <em>forking an agent run</em> — debugging &ldquo;what if the agent
            had made a different choice at step 4?&rdquo; You load a past
            checkpoint, point a new thread at it, and replay. Because nodes are
            deterministic functions of state, the replay reproduces exactly.
          </p>
        </Reveal>
        <div className="mt-6">
          <CodeBlock code={REPLAY_CODE} caption="get_state_history → pick checkpoint → new thread_id → invoke. That's a fork." />
        </div>
      </section>

      {/* ===================== MATH ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§5.4" color="emerald">
            The Determinism Contract
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Why replay reproduces exactly
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <MathEq
            expr="Sₙ = replay( ckptₖ , Uₖ₊₁ … Uₙ )"
            label="DETERMINISTIC REPLAY"
            color="emerald"
            plain="The state at step n is fully reproduced by loading checkpoint k and re-applying the same sequence of updates Uₖ₊₁…Uₙ. This only holds if nodes are deterministic — given the same state, they return the same update."
          />
          <MathEq
            expr="|history′| = min( |history|, k )"
            label="PRUNING POLICY"
            color="amber"
            plain="To bound storage, retain only the last k checkpoints. Older snapshots are evicted; the thread stays resumable from its latest checkpoint but loses the ability to rewind beyond k steps."
          />
        </div>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§5.5" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The durability mental model
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { n: "01", t: "A thread is a checkpoint list", d: "thread_id keys an ordered sequence of snapshots. One per superstep. That list IS the conversation's full, restorable history." },
            { n: "02", t: "Snapshots happen at the barrier", d: "Checkpointing piggybacks on the superstep barrier — the engine already computed the clean reduced state, so persisting it is nearly free." },
            { n: "03", t: "Replay requires determinism", d: "Time-travel only reproduces exactly if nodes are pure functions of state. Non-deterministic nodes (e.g. temperature>0 LLM calls) break the contract unless you cache outputs." },
            { n: "04", t: "One line flips durability on", d: "Pass a checkpointer to compile(). MemorySaver for dev, PostgresSaver for prod — same interface, different durability and scale guarantees." },
          ].map((k, i) => (
            <Reveal key={k.n} delay={i * 0.04}>
              <div className="flex h-full gap-4 rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <span className="font-mono text-lg text-white/25">{k.n}</span>
                <div>
                  <h3 className="text-sm font-semibold text-white">{k.t}</h3>
                  <p className="mt-1.5 text-[0.82rem] leading-relaxed text-white/55">{k.d}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== FOOTER CTA ===================== */}
      <Reveal>
        <div className="mt-16 overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-400/[0.06] to-emerald-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-amber-300">
            ✅ Phase 05 of 12 — Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            State is now permanent. Time to let a human step in.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 06 reveals{" "}
            <span className="text-white/80">human-in-the-loop interrupts</span> —
            the graph freezes mid-run, persists its checkpoint, waits for
            approval, and resumes from the exact frozen point.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
