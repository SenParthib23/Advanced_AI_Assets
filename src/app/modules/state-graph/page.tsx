import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { StateSchemaInspector } from "@/components/widgets/StateSchemaInspector";
import { StateChannelDemo } from "@/components/widgets/StateChannelDemo";

const SCHEMA_CODE = `from typing import TypedDict, Annotated
from operator import add

# 1. Declare state as a TypedDict — each KEY is a CHANNEL.
class AgentState(TypedDict):
    messages: Annotated[list, add]   # channel "messages"
    documents: Annotated[list, add]  # channel "documents"
    summary: str                     # channel "summary" (default reducer)
    retry_count: Annotated[int, take_max]  # custom reducer channel

# 2. Build the graph TYPED by that state.
graph = StateGraph(AgentState)

# 3. Every node is a pure function: state in -> PARTIAL update out.
def agent_node(state: AgentState) -> dict:
    response = llm.invoke(state["messages"])
    # returns ONLY the fields it touched — not the whole state
    return {"messages": [response], "retry_count": state["retry_count"] + 1}`;

const INPUT_OUTPUT_CODE = `# The FULL schema is what nodes share internally.
# But you can also narrow what the outside world may give / take:

class InputSchema(TypedDict):
    messages: Annotated[list, add]    # callers may ONLY send messages

class OutputSchema(TypedDict):
    answer: str                        # callers may ONLY receive answer

graph = StateGraph(
    AgentState,
    input=InputSchema,     # validates the inbound payload
    output=OutputSchema,   # filters the final return value
)
# Internal nodes can still use summary, documents, retry_count…
# but callers never see them. Encapsulation for state.`;

export default function StateGraphPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={2}
        icon="🧩"
        title="StateGraph &"
        highlight="The Channel Abstraction"
        intro={
          <>
            The single idea that everything in LangGraph rests on: state is not
            a flat object that gets overwritten — it is a collection of{" "}
            <span className="text-white/85">independently-merged channels</span>,
            each owning its own rule for how updates combine.
          </>
        }
        badges={[
          { label: "TypedDict", color: "slate" },
          { label: "Reducers", color: "emerald" },
          { label: "2 Interactive Widgets", color: "cyan" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§2.0" color="violet">
            The Foundational Concept
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            State is a set of channels, not a dictionary
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                A <strong className="text-white/90">StateGraph</strong> is a
                state machine whose nodes do <em>not</em> talk to each other by
                passing arguments. Instead, every node reads from and writes to
                a single shared object called{" "}
                <strong className="text-white/90">the state</strong>. The
                crucial twist — the one beginners miss — is that this state is
                declared as a{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  TypedDict
                </code>
                , and <strong className="text-white/90">each field of that
                dict is treated as an independent “channel”</strong> that owns
                its own <em>reducer</em> — a function that decides how a new
                value for that field merges with the old one. When a node wants
                to update the state, it returns a{" "}
                <em>partial</em> dict containing only the fields it changed, and
                the engine applies each returned value through{" "}
                <em>that field’s</em> channel reducer — appending for some
                fields, overwriting for others, running custom logic for the
                rest.
              </p>
            }
            why={
              <p>
                Because the alternative is chaos. If state were a plain mutable
                object and each node just did{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  state[“messages”] = new
                </code>
                , then two nodes running in the same superstep (say, two
                parallel tool calls) would{" "}
                <strong className="text-white/90">silently clobber each
                other</strong> — whoever writes last wins, and the other node’s
                result vanishes with no error. By making each field a channel
                with an explicit reducer, LangGraph forces you to{" "}
                <em>declare the merge semantics up front</em>:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  messages
                </code>{" "}
                uses{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  operator.add
                </code>{" "}
                so concurrent writes <em>combine</em> instead of competing; a
                summary field with no reducer uses last-writer-wins, which is
                the correct behavior for a value that should always reflect the
                latest. The channel abstraction turns{" "}
                <em>“whose write survives?”</em> from a silent bug into an{" "}
                <strong className="text-white/90">explicit, reviewable
                decision</strong>.
              </p>
            }
            backstory={
              <p>
                The word <em>channel</em> is not accidental — it is borrowed
                from <strong className="text-white/90">Google’s Pregel
                paper</strong> (2010), the Bulk Synchronous Parallel model that
                also inspired the superstep loop you’ll meet in Phase 3. In
                Pregel, vertices of a graph exchange messages through{" "}
                <em>channels</em>, and at each synchronized barrier every vertex
                consumes its inbox and emits to its outbox. LangGraph generalizes
                this: a node is a vertex, a state field is a channel, and a
                reducer is the rule that empties a channel’s inbox. The{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  Annotated[list, operator.add]
                </code>{" "}
                syntax you see everywhere is literally the LangChain team’s
                bridge between Python’s typing system and Pregel’s channel model
                — a way to <em>annotate a dict field with its merge function</em>{" "}
                without inventing a new DSL. Pydantic models and dataclasses are
                supported too, but the TypedDict + Annotated form became the{" "}
                <em>lingua franca</em> because it is zero-cost at runtime.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  In practice it is three steps. <strong>Declare</strong> a{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    TypedDict
                  </code>{" "}
                  where each key is a channel and each{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    Annotated
                  </code>{" "}
                  second argument is that channel’s reducer.{" "}
                  <strong>Build</strong> a{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    StateGraph
                  </code>{" "}
                  typed by that dict. <strong>Register</strong> nodes as plain
                  functions that accept the state and return a{" "}
                  <em>partial</em> dict of only the fields they touched. The
                  engine never asks a node for the full state back — it asks for
                  a delta, and reduces each delta field through its channel.
                </p>
                <CodeBlock code={SCHEMA_CODE} caption="State = TypedDict. Field = channel. Annotated arg = reducer." />
                <MathEq
                  expr="Sₙ[k] = reducerₖ( Sₙ₋₁[k] , Uₙ[k] )"
                  label="PER-CHANNEL REDUCTION"
                  color="emerald"
                  plain="For EACH channel k, the new value is the old value Sₙ₋₁[k] merged with this update's value Uₙ[k] using channel k's own reducer. Channels that the update didn't touch are left untouched."
                />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET 1: SCHEMA ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§2.1" color="emerald">
            Interactive · Schema Anatomy
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Dissect a real state schema
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Below is a live{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              AgentState
            </code>{" "}
            with five channels. Click any field to see what its channel does and
            exactly how it merges an incoming update. Notice that three channels{" "}
            <span className="text-emerald-300">accumulate</span>, one{" "}
            <span className="text-amber-300">overwrites</span>, and one runs a{" "}
            <span className="text-violet-300">custom</span> rule — all in the
            same state object.
          </p>
        </Reveal>
        <div className="mt-6">
          <StateSchemaInspector />
        </div>
      </section>

      {/* ===================== WIDGET 2: MERGE STEP-THROUGH ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§2.2" color="cyan">
            Interactive · The Merge Step-Through
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Watch each channel reduce, one superstep at a time
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Step through three supersteps of a real agent run. On each step a
            node emits a <em>partial</em> update{" "}
            <span className="text-amber-300">Uₙ</span> — it touches only some
            channels. Watch the right-hand column: the{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              messages
            </code>{" "}
            channel <span className="text-emerald-300">grows</span>, the{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              summary
            </code>{" "}
            channel <span className="text-amber-300">jumps</span> to the newest
            value, and{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              retry_count
            </code>{" "}
            climbs via <span className="text-violet-300">take_max</span>. Channels
            the node ignored pass through unchanged.
          </p>
        </Reveal>
        <div className="mt-6">
          <StateChannelDemo />
        </div>
      </section>

      {/* ===================== SCHEMA VARIANTS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§2.3" color="violet">
            Input · Output · and the Full Schema
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Three schemas, one graph
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            A subtle but powerful feature: the{" "}
            <em>internal</em> state schema need not equal what callers are
            allowed to send or receive. LangGraph lets you declare separate
            <span className="text-white/80"> input</span> and{" "}
            <span className="text-white/80">output</span> schemas, giving you
            real encapsulation over agent state — internal scratch fields stay
            hidden from the caller.
          </p>
        </Reveal>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <Reveal>
            <div className="h-full rounded-xl border border-cyan-400/20 bg-cyan-400/[0.03] p-5">
              <Badge color="cyan">InputSchema</Badge>
              <p className="mt-3 text-sm leading-relaxed text-white/65">
                The narrowest contract for what a caller may inject. Usually just{" "}
                <code className="font-mono text-[0.72rem]">messages</code>. This{" "}
                <em>validates</em> the inbound payload — send an unknown field and
                LangGraph rejects it.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="h-full rounded-xl border border-violet-400/20 bg-violet-400/[0.03] p-5">
              <Badge color="violet">Full StateSchema</Badge>
              <p className="mt-3 text-sm leading-relaxed text-white/65">
                The superset nodes actually share internally. Includes scratch
                fields like{" "}
                <code className="font-mono text-[0.72rem]">retry_count</code>,{" "}
                <code className="font-mono text-[0.72rem]">documents</code>,{" "}
                <code className="font-mono text-[0.72rem]">summary</code> — the
                agent’s private working memory across the loop.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="h-full rounded-xl border border-emerald-400/20 bg-emerald-400/[0.03] p-5">
              <Badge color="emerald">OutputSchema</Badge>
              <p className="mt-3 text-sm leading-relaxed text-white/65">
                The narrowest contract for what a caller may read back. Filters
                the final state so internal noise never leaks out — callers get{" "}
                <code className="font-mono text-[0.72rem]">answer</code>, not your
                retry counters or retrieved docs.
              </p>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-4">
            <CodeBlock code={INPUT_OUTPUT_CODE} caption="Separate input/output schemas = encapsulation for agent state." />
          </div>
        </Reveal>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§2.4" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Four things to never forget
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            {
              n: "01",
              t: "A field is a channel",
              d: "Each state key is not a slot that gets overwritten — it is a channel with its own reducer. Declare the reducer once and the engine respects it forever.",
            },
            {
              n: "02",
              t: "Nodes return deltas, not full state",
              d: "A node never hands back the whole object. It returns a partial dict of only the fields it changed. The engine reduces each touched field.",
            },
            {
              n: "03",
              t: "No reducer = last-writer-wins",
              d: "A bare field (no Annotated second arg) uses the default reducer: the newest value simply replaces the old. Correct for fresh data, wrong for accumulators.",
            },
            {
              n: "04",
              t: "Untouched channels are preserved",
              d: "If an update omits a channel, that channel passes through to the next superstep unchanged — the engine only reduces what the delta touches.",
            },
          ].map((k, i) => (
            <Reveal key={k.n} delay={i * 0.04}>
              <div className="flex h-full gap-4 rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <span className="font-mono text-lg text-white/25">{k.n}</span>
                <div>
                  <h3 className="text-sm font-semibold text-white">{k.t}</h3>
                  <p className="mt-1.5 text-[0.82rem] leading-relaxed text-white/55">
                    {k.d}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== FOOTER CTA ===================== */}
      <Reveal>
        <div className="mt-16 overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.06] to-cyan-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-violet-300">
            ✅ Phase 02 of 12 — Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            Channels mastered. Now make them move in loops.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 03 reveals the{" "}
            <span className="text-white/80">Pregel superstep execution
            model</span> and the conditional edge that turns this static graph
            into a genuine autonomous cycle.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
