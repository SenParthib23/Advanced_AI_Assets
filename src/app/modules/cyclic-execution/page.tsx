import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { PregelExecutor } from "@/components/widgets/PregelExecutor";
import { ConditionalRouter } from "@/components/widgets/ConditionalRouter";

const COMPILE_CODE = `from langgraph.graph import StateGraph, START, END

graph = StateGraph(AgentState)
graph.add_node("agent", agent_node)
graph.add_node("tools", tool_node)

# A NORMAL edge: deterministic. "after agent, always go to router."
graph.add_edge(START, "agent")

# A CONDITIONAL edge: the function reads state, returns next node.
def route(state):
    if state["messages"][-1].tool_calls:
        return "tools"
    return END

graph.add_conditional_edges("agent", route)

# This static edge CLOSES THE CYCLE.
graph.add_edge("tools", "agent")

# The recursion_limit is the hard wall against infinite loops.
app = graph.compile(
    checkpointer=PostgresSaver(...),
    # recursion_limit=25 is the default; raise with caution.
)`;

const REACT_CODE = `# The ReAct loop IS a cyclic graph. add_conditional_edges
# is literally what makes "reason -> act -> observe -> repeat" possible.

while not_done:          # ← the cycle, expressed imperatively
    thought  = llm(state) # reason
    if thought.needs_tool:
        result = run_tool(thought.tool_call)  # act
        state += result                        # observe
    else:
        return thought.answer                  # terminate

# LangGraph replaces this fragile while-loop with a checkpointed,
# recoverable, superstep-driven GRAPH.`;

export default function CyclicExecutionPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={3}
        icon="🔄"
        title="Cyclic Execution &"
        highlight="The Pregel Superstep Model"
        intro={
          <>
            How LangGraph actually <em>runs</em> a graph that loops. We dissect
            the Bulk Synchronous Parallel engine: the frontier, the barrier, the{" "}
            <span className="text-white/85">conditional edge</span> that creates
            cycles, and the recursion limit that stops them.
          </>
        }
        badges={[
          { label: "BSP / Pregel", color: "slate" },
          { label: "Conditional Edges", color: "amber" },
          { label: "2 Interactive Widgets", color: "cyan" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§3.0" color="violet">
            The Runtime Engine
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Execution is chopped into synchronized supersteps
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                When you call{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  app.invoke(...)
                </code>
                , LangGraph does <em>not</em> recursively walk the graph in one
                breath. Instead it runs a{" "}
                <strong className="text-white/90">Bulk Synchronous Parallel
                (BSP)</strong> loop borrowed from Google&apos;s Pregel system.
                Execution is divided into discrete rounds called{" "}
                <strong className="text-white/90">supersteps</strong>. In each
                superstep, the engine identifies a{" "}
                <strong className="text-white/90">frontier</strong> — the set of
                nodes whose turn it is to run — executes them, then hits a{" "}
                <strong className="text-white/90">barrier</strong> where every
                node&apos;s partial output is reduced into the shared channel
                state. After the barrier, the engine recomputes the next frontier
                by following the edges outward from the nodes that just ran, and
                the cycle repeats. The whole loop ends only when the frontier is
                empty (the <code className="font-mono text-[0.72rem]">__end__</code> node was reached) or when a hard{" "}
                <strong className="text-white/90">recursion limit</strong> is
                crossed.
              </p>
            }
            why={
              <p>
                The superstep model exists to make concurrent execution{" "}
                <em>safe and predictable</em>. Agents frequently{" "}
                <em>fan out</em>: a single routing decision can send work to two
                or three nodes at once (parallel tool calls, multiple
                sub-agents). If those nodes wrote to shared state
                willy-nilly, you&apos;d get race conditions. The BSP barrier{" "}
                <strong className="text-white/90">solves this by
                construction</strong>: nodes run and write to a{" "}
                <em>private</em> scratchpad during the superstep, and only at the
                barrier are all those writes reconciled through the channel
                reducers you declared in Phase 2. No node ever sees a half-merged
                state. The second reason is{" "}
                <strong className="text-white/90">determinism</strong>: because
                the barrier is the only place state changes, every superstep
                produces a clean, checkpoint-able snapshot — which is the entire
                foundation for state recovery and time-travel in Phase 5.
              </p>
            }
            backstory={
              <p>
                Graph-processing engines have wrestled with cycles for decades.
                <strong className="text-white/90"> MapReduce</strong> (2004) was
                strictly acyclic — one pass, done. <strong className="text-white/90">
                Pregel</strong> (Malewicz et al., Google, 2010) was the
                breakthrough: a{" "}
                <em>vertex-centric</em> model where computation proceeds in{" "}
                <em>synchronized supersteps</em> with a global barrier, and{" "}
                <em>vertices vote to halt</em> when they have no more work —
                exactly LangGraph&apos;s frontier-becomes-empty termination.
                Apache Giraph and Spark GraphX inherited Pregel. LangGraph&apos;s
                contribution was to realize that an{" "}
                <strong className="text-white/90">LLM agent is a graph vertex
                whose &ldquo;messages&rdquo; are tool calls and reasoning
                traces</strong>, and that the Pregel loop is the perfect runtime
                for the ReAct pattern (Reason-Act-Observe, Yao et al. 2022).
                Before LangGraph, that loop was a fragile{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  while True
                </code>{" "}
                in a script — unrecoverable, unobservable, and unable to pause.
                The superstep model elevates it to a first-class, durable
                abstraction.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  A superstep has three phases. <strong>(1) Schedule:</strong>{" "}
                  the engine collects the frontier — nodes whose inbound edges
                  have all fired (or the entry node, for superstep 1).{" "}
                  <strong>(2) Execute:</strong> each frontier node runs; it reads
                  the current state and returns a partial update delta (writes go
                  to a scratchpad, not live state). <strong>(3) Barrier:</strong>{" "}
                  every delta is reduced through its channel; the unified new
                  state is checkpointed; then edges are evaluated to build the{" "}
                  <em>next</em> frontier. A{" "}
                  <strong className="text-white/90">conditional edge</strong> is
                  just a function invoked at the barrier that returns the name of
                  the next node (or a list of names for fan-out). The{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    recursion_limit
                  </code>{" "}
                  counts supersteps and aborts if exceeded.
                </p>
                <CodeBlock code={COMPILE_CODE} caption="Normal edges are static; conditional edges read state and return the next node." />
                <MathEq
                  expr="executions ≤ recursion_limit   (default 25)"
                  label="THE TERMINATION GUARANTEE"
                  color="rose"
                  plain="No matter how tangled the cycle, the engine will never run more than recursion_limit supersteps. It is the hard wall that converts an unbounded loop into a guaranteed-to-halt computation."
                />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET 1: PREGEL EXECUTOR ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§3.1" color="cyan">
            Interactive · The Superstep Engine
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Step through a real cyclic execution
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            This traces a full agent run across six supersteps. Watch the{" "}
            <span className="text-violet-300">frontier</span> (which nodes are
            active), the barrier where the conditional edge re-evaluates, and the{" "}
            <span className="text-cyan-300">recursion-limit meter</span> counting
            down. The cyan arc is the cycle that{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              tools → agent
            </code>{" "}
            closes.
          </p>
        </Reveal>
        <div className="mt-6">
          <PregelExecutor />
        </div>
      </section>

      {/* ===================== WIDGET 2: ROUTER ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§3.2" color="amber">
            Interactive · The Conditional Edge
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Routing is a pure function of state
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            A conditional edge is just a function: <em>state in → next node name
            out</em>. Toggle what the agent&apos;s last message looks like and
            watch the routing decision — including the recursion-limit crash
            that prevents infinite loops.
          </p>
        </Reveal>
        <div className="mt-6">
          <ConditionalRouter />
        </div>
      </section>

      {/* ===================== DAG vs CYCLE ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§3.3" color="violet">
            The Defining Break · DAG vs Cyclic Graph
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Why cycles are not a bug, they are the feature
          </h2>
        </Reveal>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-xl border border-white/8 bg-white/[0.015] p-5">
              <Badge color="slate">Airflow · Prefect · Celery</Badge>
              <h3 className="mt-3 text-sm font-semibold text-white/80">
                Directed Acyclic Graph (DAG)
              </h3>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-white/55">
                Data flows one direction. A task finishes, hands output to the
                next, and is done. Perfect for ETL — but{" "}
                <span className="text-rose-300">fatal for agents</span>, because
                an agent&apos;s value is precisely that it{" "}
                <em>does not know in advance how many steps it needs</em>. A DAG
                forces you to pre-declare the exact sequence, defeating the
                autonomy.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="h-full rounded-xl border border-cyan-400/20 bg-cyan-400/[0.04] p-5">
              <Badge color="cyan">LangGraph</Badge>
              <h3 className="mt-3 text-sm font-semibold text-white/80">
                Cyclic Execution Graph
              </h3>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-white/55">
                Edges can loop back. A conditional edge lets the graph{" "}
                <em className="text-cyan-200">decide at runtime</em> whether to
                continue looping or terminate. The agent can{" "}
                <span className="text-cyan-300">perceive → reason → act → observe
                → repeat</span> until it is genuinely satisfied — bounded only by
                the recursion limit, never by a pre-written script.
              </p>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-4">
            <CodeBlock code={REACT_CODE} caption="The ReAct loop, before and after LangGraph — from fragile while-loop to durable superstep graph." />
          </div>
        </Reveal>
      </section>

      {/* ===================== MATH SECTION ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§3.4" color="emerald">
            The Convergence Math
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Reasoning about whether a cycle halts
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            The recursion limit is a blunt instrument. For deeper reasoning, we
            model the loop as a probabilistic process and ask:{" "}
            <em>on average, how long does this agent run?</em>
          </p>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <MathEq
            expr="E[L] = Σₙ n · pₙ"
            label="EXPECTED LOOP LENGTH"
            color="emerald"
            plain="The expected number of supersteps E[L] is the probability-weighted sum of all possible loop lengths — where pₙ is the probability the agent terminates exactly at superstep n. A well-tuned agent has low E[L]; a flaky one drifts toward the recursion limit."
          />
          <MathEq
            expr="E_max = R × |N|,   executions ≤ R"
            label="WORST-CASE NODE EXECUTIONS"
            color="amber"
            plain="With recursion limit R and node set N, the total work is bounded by R supersteps. The hard cap guarantees termination even in the pathological case where the conditional edge never chooses END."
          />
        </div>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§3.5" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The four-part superstep rhythm
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { n: "01", t: "Frontier", d: "The set of nodes scheduled to run this superstep — computed from inbound edges firing." },
            { n: "02", t: "Execute", d: "Each frontier node reads state, returns a partial delta. Writes go to a scratchpad, not live state." },
            { n: "03", t: "Barrier", d: "All deltas are reduced through channels. The unified state is snapshotted. This is the only place state changes." },
            { n: "04", t: "Re-route", d: "Edges fire to build the next frontier. Conditional edges read state and pick the next node(s). Loop or halt." },
          ].map((k, i) => (
            <Reveal key={k.n} delay={i * 0.04}>
              <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <span className="font-mono text-lg text-white/25">{k.n}</span>
                <h3 className="mt-1 text-sm font-semibold text-white">{k.t}</h3>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-white/55">{k.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== FOOTER CTA ===================== */}
      <Reveal>
        <div className="mt-16 overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-400/[0.06] to-violet-500/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-amber-300">
            ✅ Phase 03 of 12 — Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            The engine breathes. Now make the merges provably correct.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 04 opens the{" "}
            <span className="text-white/80">reducer algebra</span> — the
            associativity and commutativity laws that keep parallel-branch merges
            deterministic, no matter what order they arrive in.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
