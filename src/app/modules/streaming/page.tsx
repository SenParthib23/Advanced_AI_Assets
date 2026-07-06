import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { StreamingVisualizer } from "@/components/widgets/StreamingVisualizer";

const TOKEN_STREAM_CODE = `# MODE 1: Token streaming — the LLM's reply appears word-by-word.
# Use astream() for full-state chunks, or stream_mode="messages"
# for raw token deltas from the model.

async for chunk, metadata in app.astream(
    {"messages": [user_msg]},
    config,
    stream_mode="messages",   # ← token-level deltas
):
    # chunk is ONE token (or token-group) from the LLM.
    # metadata["langgraph_node"] tells you WHICH agent produced it.
    print(chunk.content, end="", flush=True)

# This gives sub-second first-token latency instead of waiting
# for the entire generation to finish before showing anything.`;

const EVENT_STREAM_CODE = `# MODE 2: Event / state-diff streaming — you see each node's
# update as it happens, including tool calls and state mutations.

async for event in app.astream_events(
    {"messages": [user_msg]}, config, version="v2",
):
    kind = event["event"]
    if kind == "on_chat_model_stream":
        # a token delta from an LLM node
        pass
    elif kind == "on_tool_start":
        print(f"tool starting: {event['name']}")
    elif kind == "on_chain_end" and event["name"] == "tools":
        # a node just finished — inspect its state diff
        print(f"node {event['name']} emitted update")

# astream_events gives a FULL event taxonomy: model starts/ends,
# tool calls, node boundaries, state diffs — the observability layer.`;

const TRACE_CODE = `# OBSERVABILITY: LangSmith tracing captures the full execution
# tree of a multi-agent run — every node, every tool call, every
# token, every state transition — for post-hoc debugging.

import langsmith
# Just set the env var; LangGraph auto-instruments every run:
#   os.environ["LANGCHAIN_TRACING_V2"] = "true"
#   os.environ["LANGCHAIN_API_KEY"] = "ls__..."

# Each run becomes a trace in the LangSmith UI:
#   - nested span per node
#   - every LLM call with prompt + completion + tokens + cost
#   - every tool call with args + result + latency
#   - the full state at each superstep
# → search, filter, compare, replay, and build eval sets.`;

export default function StreamingPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={9}
        icon="📡"
        title="Streaming &"
        highlight="Observability"
        intro={
          <>
            A multi-agent run can take seconds to minutes.{" "}
            <span className="text-white/85">Streaming</span> delivers output as
            it&apos;s produced — token-by-token or event-by-event — while{" "}
            <span className="text-white/85">tracing</span> records the full
            execution tree for debugging.
          </>
        }
        badges={[
          { label: "astream_events", color: "cyan" },
          { label: "State Diffs", color: "violet" },
          { label: "LangSmith", color: "emerald" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§9.0" color="violet">
            Real-Time Output
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Stream as you go, trace for later
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                <strong className="text-white/90">Streaming</strong> is the
                ability to receive a graph&apos;s output{" "}
                <em>incrementally, as it is produced</em>, rather than waiting
                for the entire run to finish before seeing anything. LangGraph
                offers two streaming modes. <strong className="text-white/90">
                Token streaming</strong> (
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  stream_mode=&ldquo;messages&rdquo;
                </code>
                ) emits each token (or token-group) the LLM generates, so text
                appears word-by-word. <strong className="text-white/90">Event /
                state-diff streaming</strong> (
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  astream_events
                </code>
                ) emits a structured event every time something meaningful
                happens — a node starts, a tool is called, a state channel is
                mutated — giving you a live feed of the graph&apos;s internal
                activity. <strong className="text-white/90">Observability</strong>{" "}
                extends this to post-hoc analysis:{" "}
                <strong className="text-white/90">tracing</strong> (via
                LangSmith) captures the entire execution tree — every node,
                every LLM call with its prompt and tokens, every tool invocation,
                every state transition — as a searchable, replayable record.
              </p>
            }
            why={
              <p>
                Because waiting is unacceptable and debugging multi-agent runs is
                hell without it. An agent that reasons, calls three tools, and
                loops twice might take 30 seconds to produce a final answer.
                Without token streaming, the user stares at a spinner for half a
                minute — a terrible UX that <strong className="text-white/90">
                destroys perceived performance</strong>. Streaming the tokens
                gives sub-second first-token latency: the user sees the agent
                &ldquo;thinking&rdquo; immediately and reads the answer as it
                forms, exactly like ChatGPT. Event streaming solves the{" "}
                <em>transparency</em> problem: in a multi-agent system, you
                cannot tell from the final answer alone{" "}
                <em>which agent did what, or why</em>. The event feed shows you
                the reasoning unfolding — &ldquo;agent called web_search&rdquo;,
                &ldquo;tools returned results&rdquo;, &ldquo;agent looped
                again&rdquo; — so you can build live progress UIs and catch
                runaway loops early. And tracing solves the{" "}
                <em>forensics</em> problem: when a production agent gives a wrong
                answer, you need to rewind and find{" "}
                <em>which node hallucinated, with what prompt, at what cost</em>.
                The trace is your black box flight recorder.
              </p>
            }
            backstory={
              <p>
                Streaming is an old idea borrowed from network I/O. The{" "}
                <strong className="text-white/90">chunked transfer encoding</strong>{" "}
                of HTTP/1.1 (1999) let servers flush data as it was generated
                instead of buffering the whole response — the same principle
                behind every live-text chat UI today. Node.js{" "}
                <strong className="text-white/90">streams</strong> and Python{" "}
                <strong className="text-white/90">async generators</strong> (
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  async for
                </code>
                ) generalized this to application logic. LangGraph adopts the
                async-generator pattern:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  astream
                </code>{" "}
                and{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  astream_events
                </code>{" "}
                yield chunks as the superstep engine produces them. On the
                observability side, the lineage is{" "}
                <strong className="text-white/90">distributed tracing</strong> —
                OpenTelemetry, Jaeger, Zipkin — which capture nested spans of
                microservice calls for latency analysis. LangSmith applies the
                exact same span-tree model to agents: each node is a span, each
                LLM/tool call a child span, and the whole run is a trace you can
                inspect, filter, and replay.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  For token streaming, call{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    app.astream(input, config, stream_mode=&ldquo;messages&rdquo;)
                  </code>{" "}
                  and iterate the async generator — each yielded chunk is a token
                  delta, with metadata telling you which node produced it. For
                  events, call{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    app.astream_events(input, config, version=&ldquo;v2&rdquo;)
                  </code>{" "}
                  and switch on{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    event[&ldquo;event&rdquo;]
                  </code>{" "}
                  — the taxonomy includes{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    on_chat_model_stream
                  </code>
                  ,{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    on_tool_start
                  </code>
                  ,{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    on_chain_end
                  </code>
                  , and state-diff events. For tracing, set two env vars
                  (<code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    LANGCHAIN_TRACING_V2=true
                  </code>
                  ) and LangGraph auto-instruments every run.
                </p>
                <CodeBlock code={EVENT_STREAM_CODE} caption="astream_events: a full event taxonomy for live observability." />
                <MathEq
                  expr="latency_first = tₘ_start + tₘ_first_token"
                  label="FIRST-TOKEN LATENCY"
                  color="cyan"
                  plain="The time until the user sees the first token is the model's startup time plus the time to generate the first token — not the full generation time. Streaming makes the app feel N× faster."
                />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET: STREAMING VISUALIZER ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§9.1" color="cyan">
            Interactive · The Stream
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Watch tokens and events flow in real time
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Toggle between{" "}
            <span className="text-cyan-300">token streaming</span> (the
            agent&apos;s reply appearing word-by-word with a live cursor) and{" "}
            <span className="text-violet-300">state-diff events</span> (each node
            completion and tool call as a structured event). Hit{" "}
            <span className="text-cyan-300">▶ stream</span> to simulate a real
            async generator.
          </p>
        </Reveal>
        <div className="mt-6">
          <StreamingVisualizer />
        </div>
      </section>

      {/* ===================== STREAMING MODES ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§9.2" color="violet">
            Two Modes, Two Uses
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Token stream vs event stream
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-xl border border-cyan-400/20 bg-cyan-400/[0.03] p-5">
              <Badge color="cyan">stream_mode=&quot;messages&quot;</Badge>
              <h3 className="mt-3 text-sm font-semibold text-white/80">
                Token Streaming
              </h3>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-white/55">
                Emits raw LLM token deltas. Use when you want to render the
                agent&apos;s reply word-by-word in a chat UI — maximum perceived
                speed. Each chunk includes metadata identifying which node
                produced it, so you can attribute text to specific agents in a
                multi-agent run.
              </p>
              <div className="mt-3">
                <CodeBlock code={TOKEN_STREAM_CODE} label="python" />
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="h-full rounded-xl border border-violet-400/20 bg-violet-400/[0.03] p-5">
              <Badge color="violet">astream_events</Badge>
              <h3 className="mt-3 text-sm font-semibold text-white/80">
                Event / State-Diff Streaming
              </h3>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-white/55">
                Emits structured events: node starts/ends, tool calls, model
                streams, state mutations. Use for live progress dashboards,
                tool-call logging, and detecting runaway loops early. This is
                the observability primitive for multi-agent systems.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===================== TRACING ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§9.3" color="emerald">
            Tracing · The Flight Recorder
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Post-hoc debugging with LangSmith
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Streaming is for the present moment; tracing is for the past. When a
            production agent goes wrong, the trace is your forensic record — a
            nested span tree of every node, call, token, and cost.
          </p>
        </Reveal>
        <div className="mt-6">
          <CodeBlock code={TRACE_CODE} caption="Set two env vars → every run becomes an inspectable, replayable trace." />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "🌲", t: "Nested spans", d: "Every node is a span; LLM and tool calls are child spans. The full call tree is visible." },
            { icon: "💰", t: "Cost tracking", d: "Token counts and dollar cost per call, per node, per run — aggregated automatically." },
            { icon: "🔍", t: "Search & filter", d: "Find traces by input, output, latency, or error. Compare runs side by side." },
            { icon: "🔄", t: "Replay & eval", d: "Turn a trace into a test case. Build eval datasets from real production runs." },
          ].map((f, i) => (
            <Reveal key={f.t} delay={i * 0.04}>
              <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <span className="text-xl">{f.icon}</span>
                <h3 className="mt-2 text-sm font-semibold text-white">{f.t}</h3>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-white/55">{f.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== MATH ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§9.4" color="emerald">
            The Latency Math
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Why streaming feels so much faster
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <MathEq
            expr="T_stream ≤ T_start + T_first   <<   T_full"
            label="PERCEIVED LATENCY"
            color="cyan"
            plain="With streaming, the user sees output after just the startup + first-token time — far less than the full generation time. The app feels responsive long before the answer is complete."
          />
          <MathEq
            expr="events = { on_chain_*, on_chat_model_*, on_tool_* }"
            label="EVENT TAXONOMY"
            color="violet"
            plain="The stream yields a typed set of events: chain (node) lifecycle, chat-model (LLM) streaming, and tool lifecycle. Together they reconstruct the entire execution as a live, filterable feed."
          />
        </div>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§9.5" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The streaming mental model
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { n: "01", t: "Tokens for UX, events for ops", d: "Token streaming makes the UI feel fast; event streaming makes the system observable. Use both — they serve different audiences (user vs developer)." },
            { n: "02", t: "astream is an async generator", d: "Both modes are async iterables. You consume them with async for, yielding chunks as the superstep engine produces them." },
            { n: "03", t: "Events have metadata", d: "Each event carries the node name, so in a multi-agent run you know exactly which agent produced each token or called each tool." },
            { n: "04", t: "Tracing is the black box", d: "Streaming is real-time; tracing is forensic. LangSmith captures the full span tree for post-hoc debugging, cost analysis, and eval set building." },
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
        <div className="mt-16 overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.06] to-emerald-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-cyan-300">
            ✅ Phase 09 of 12 — Last Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            All eight concepts mastered. Time to play.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 10 opens the{" "}
            <span className="text-white/80">Cognitive Sandbox</span> — a live
            control panel where you tune recursion limit, memory window, and
            token budget, and watch risk &amp; cost metrics update in real time.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
