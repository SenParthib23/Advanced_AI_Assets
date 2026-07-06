import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { HumanInTheLoopSimulator } from "@/components/widgets/HumanInTheLoopSimulator";

const INTERRUPT_CODE = `from langgraph.graph import StateGraph, START, END

graph = StateGraph(AgentState)
graph.add_node("agent", agent_node)
graph.add_node("human_review", review_node)   # the gate
graph.add_node("execute_tool", tool_node)

graph.add_edge(START, "agent")
graph.add_edge("agent", "human_review")
graph.add_edge("human_review", "execute_tool")
graph.add_edge("execute_tool", END)

# The one-line switch: freeze BEFORE this node runs.
app = graph.compile(
    checkpointer=PostgresSaver(...),
    interrupt_before=["human_review"],   # ← pause here
)

# .invoke() now STOPS at human_review. The graph is frozen.
config = {"configurable": {"thread_id": "t-1"}}
app.invoke({"messages": [msg]}, config)
# → returns with "agent" done, "human_review" NOT yet run.`;

const RESUME_CODE = `# At this point the graph is PAUSED at human_review.
# Its state is durably checkpointed (ckpt-N from Phase 5).

# Inspect the frozen state — what did the agent propose?
state = app.get_state(config)
print(state.values["messages"][-1].tool_calls)
# → [{"name": "send_email", "args": {...}}]

# OPTION A: human APPROVES → just resume. Tool executes.
app.invoke(None, config)   # None = no new input, continue

# OPTION B: human EDITS the state first, then resumes.
app.update_state(config, {"messages": [edited_msg]})
app.invoke(None, config)   # resumes with the edited args

# In ALL cases, the graph resumes from ckpt-N — the exact
# frozen snapshot. No re-computation of prior steps.`;

const DYNAMIC_INTERRUPT_CODE = `# LangGraph also supports a dynamic interrupt() INSIDE a node,
# decided at runtime rather than at compile time.

from langgraph.types import interrupt

def review_node(state):
    proposal = state["messages"][-1].tool_call
    if is_sensitive(proposal):        # runtime decision
        # PAUSE here. Human feedback is captured into "decision".
        decision = interrupt({"review": proposal})
        if decision == "reject":
            return {"messages": [rejection_msg]}
    return {}  # nothing to gate — proceed normally`;

export default function HumanInTheLoopPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={6}
        icon="🤚"
        title="Human-in-the-Loop Interrupts &"
        highlight="Pause / Resume"
        intro={
          <>
            The graph can <span className="text-white/85">freeze
            mid-execution</span>, persist its checkpoint, wait indefinitely for a
            human, and resume from the exact frozen point. This is only possible
            because of checkpointing — and it unlocks safe, auditable agents.
          </>
        }
        badges={[
          { label: "interrupt_before", color: "amber" },
          { label: "interrupt_after", color: "cyan" },
          { label: "interrupt()", color: "violet" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§6.0" color="violet">
            Controlled Pausing
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            An interrupt freezes the graph at a node boundary
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                A <strong className="text-white/90">human-in-the-loop
                interrupt</strong> is a designated pause point where the graph
                engine <em>stops execution before (or after) a specific
                node</em>, persists the current state as a checkpoint, and{" "}
                <em>yields control back to your application</em> — the caller.
                Instead of barreling from start to end, the run halts at the
                gate, durable and frozen, until you explicitly tell it to
                continue (or to continue with edited state). You set this up
                either statically — by passing{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  interrupt_before=[&ldquo;human_review&rdquo;]
                </code>{" "}
                at compile time — or dynamically, by calling the{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  interrupt()
                </code>{" "}
                primitive <em>inside</em> a node, decided at runtime. In both
                cases the effect is identical: the graph suspends, its state is
                safe, and resumption picks up from the exact frozen checkpoint.
              </p>
            }
            why={
              <p>
                Because an autonomous agent that can take{" "}
                <strong className="text-white/90">irreversible, high-stakes
                actions</strong> — sending an email, executing a trade, deleting
                a database row, calling a paid API — is dangerous without a human
                in the loop. A hand-rolled agent loop has no clean way to pause:
                you would have to build your own state persistence, your own
                resume logic, your own notification system, and pray nothing
                crashed in between. LangGraph&apos;s interrupts make this{" "}
                <em>trivial and robust</em> because the hard part — durable
                state capture — is already solved by checkpointing (Phase 5). The
                interrupt is literally just a checkpoint boundary with a{" "}
                <em>&ldquo;stop here and wait&rdquo;</em> flag. Beyond safety,
                this also enables <strong className="text-white/90">iterative
                refinement</strong>: a human can review the agent&apos;s draft,
                edit the state, and let the graph regenerate a better answer from
                the corrected checkpoint. And because the pause is durable, the
                human doesn&apos;t even need to be online right now — they can
                approve tomorrow, and the graph resumes perfectly.
              </p>
            }
            backstory={
              <p>
                The need for human approval gates long predates LLMs. In{" "}
                <strong className="text-white/90">CI/CD pipelines</strong>, a
                &ldquo;manual approval&rdquo; step halts a deployment until an
                engineer clicks approve. In <strong className="text-white/90">
                BPMN</strong> (Business Process Model and Notation), user tasks
                are first-class pause points in a workflow. In{" "}
                <strong className="text-white/90">legal &amp; medical
                systems</strong>, a &ldquo;four-eyes principle&rdquo; requires a
                second human to sign off before an action is committed. LangGraph
                brings this same discipline to agents: the{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  interrupt_before
                </code>{" "}
                /{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  interrupt_after
                </code>{" "}
                list is the agent equivalent of a deployment approval gate. The
                deeper lineage is <strong className="text-white/90">coroutines
                and async/await</strong>: just as{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  await
                </code>{" "}
                suspends a function until a promise resolves, an interrupt
                suspends a graph until a human resolves. The graph is a
                resumable coroutine whose &ldquo;await&rdquo; can last hours or
                days, because the checkpoint is its frozen continuation.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  You compile with{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    interrupt_before
                  </code>{" "}
                  listing the node(s) to pause before. When the engine reaches
                  that node, it snapshots the state and returns to the caller
                  with a status of{" "}
                  <em>interrupted</em>. Your application then{" "}
                  <em>inspects</em> the frozen state via{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    get_state
                  </code>
                  , shows it to a human, and either{" "}
                  <strong>(a) resumes</strong> by calling{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    invoke(None, config)
                  </code>{" "}
                  (approve as-is), or{" "}
                  <strong>(b) edits then resumes</strong> via{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    update_state
                  </code>{" "}
                  followed by invoke. For runtime-decided pauses, call{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    interrupt()
                  </code>{" "}
                  inside a node — it captures a value and pauses.
                </p>
                <CodeBlock code={INTERRUPT_CODE} caption="interrupt_before = the compile-time gate. The graph stops BEFORE the listed node." />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET: HITL SIMULATOR ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§6.1" color="cyan">
            Interactive · The Approval Gate
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Run a graph that freezes for human approval
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            An agent proposes sending a{" "}
            <span className="text-amber-300">$4,200 refund email</span>. Run the
            graph until it hits the{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              human_review
            </code>{" "}
            interrupt — it will{" "}
            <span className="text-amber-300">freeze</span> and checkpoint. Then
            choose to <span className="text-emerald-300">approve</span>,{" "}
            <span className="text-violet-300">edit the args</span>, or{" "}
            <span className="text-rose-300">reject</span>. Watch it{" "}
            <span className="text-cyan-300">resume</span> from the exact frozen
            checkpoint.
          </p>
        </Reveal>
        <div className="mt-6">
          <HumanInTheLoopSimulator />
        </div>
      </section>

      {/* ===================== RESUME + UPDATE ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§6.2" color="emerald">
            The Resume Primitives
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Three ways to resolve a pause
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Once frozen, the graph is at your mercy. You can inspect the proposed
            action, approve it as-is, edit the state before continuing, or
            reject. Every path resumes from the same checkpoint — no prior work
            is recomputed.
          </p>
        </Reveal>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            {
              t: "Approve",
              icon: "✓",
              c: "emerald" as const,
              d: "Call invoke(None, config). The graph continues to the next node exactly as the agent intended — the tool executes.",
            },
            {
              t: "Edit then resume",
              icon: "✎",
              c: "violet" as const,
              d: "Call update_state to inject corrected values, then invoke(None). The graph resumes with the human's edits baked into the checkpoint.",
            },
            {
              t: "Reject",
              icon: "↩",
              c: "rose" as const,
              d: "Use update_state to route back to the agent, or edit the state to a rejection message. The agent re-plans without executing the tool.",
            },
          ].map((r, i) => (
            <Reveal key={r.t} delay={i * 0.04}>
              <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <div className="flex items-center gap-2">
                  <Badge color={r.c}>
                    {r.icon} {r.t}
                  </Badge>
                </div>
                <p className="mt-3 text-[0.82rem] leading-relaxed text-white/55">
                  {r.d}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-4">
            <CodeBlock code={RESUME_CODE} caption="get_state to inspect → update_state to edit → invoke(None) to resume. The frozen checkpoint is the continuation." />
          </div>
        </Reveal>
      </section>

      {/* ===================== DYNAMIC INTERRUPT ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§6.3" color="violet">
            The Dynamic interrupt() Primitive
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Decide to pause at runtime, not compile time
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              interrupt_before
            </code>{" "}
            is static — you know the gate at build time. But sometimes the need
            to pause is{" "}
            <em>conditional</em>: only stop if the action is sensitive. The{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              interrupt()
            </code>{" "}
            primitive, called inside a node, lets you make that call at runtime —
            like an{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              await
            </code>{" "}
            for a human.
          </p>
        </Reveal>
        <div className="mt-6">
          <CodeBlock code={DYNAMIC_INTERRUPT_CODE} caption="interrupt() inside a node = a runtime pause, like await for a human response." />
        </div>
      </section>

      {/* ===================== MATH ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§6.4" color="emerald">
            The Pause/Resume Invariant
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Resume equals continue
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <MathEq
            expr="resume(ckpt_interrupt) = continue( )"
            label="PAUSE/RESUME FIDELITY"
            color="emerald"
            plain="Resuming an interrupted graph produces the exact same result as if the interrupt never happened and execution had simply continued. The checkpoint is a faithful frozen continuation — no information is lost."
          />
          <MathEq
            expr="t_pause → ∞,  resume valid"
            label="DURABLE WAIT"
            color="amber"
            plain="The pause can last arbitrarily long — seconds, hours, days — because the state is durably persisted. The graph resumes correctly no matter when the human responds, as long as the checkpoint survives."
          />
        </div>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§6.5" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The HITL mental model
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { n: "01", t: "Interrupt = checkpoint + wait", d: "An interrupt is just a superstep barrier where the engine saves state and yields to the caller instead of continuing. It reuses the checkpointing machinery from Phase 5." },
            { n: "02", t: "Static vs dynamic", d: "interrupt_before is a compile-time gate. interrupt() inside a node is a runtime decision. Use static when you always pause; dynamic when the need is conditional." },
            { n: "03", t: "Three resolutions", d: "Approve (invoke None), edit (update_state then invoke), or reject (route back). All resume from the frozen checkpoint without recomputing prior steps." },
            { n: "04", t: "The wait is unbounded", d: "Because the checkpoint is durable, the human can respond tomorrow. This makes asynchronous, multi-day approval workflows possible on the same graph." },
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
        <div className="mt-16 overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.06] to-amber-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-cyan-300">
            ✅ Phase 06 of 12 — Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            Pauses mastered. Now teach the agent to remember.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 07 untangles{" "}
            <span className="text-white/80">memory management</span> — the
            critical split between short-term scratchpad (within-thread) and
            long-term store (cross-session, semantic).
          </p>
        </div>
      </Reveal>
    </div>
  );
}
