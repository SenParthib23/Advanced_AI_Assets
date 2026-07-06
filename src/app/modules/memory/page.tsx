import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { MemoryWindowVisualizer } from "@/components/widgets/MemoryWindowVisualizer";
import { StoreExplorer } from "@/components/widgets/StoreExplorer";

const SHORT_TERM_CODE = `# SHORT-TERM memory is just the state held in checkpoints.
# It is the messages list — the within-thread scratchpad.

class AgentState(TypedDict):
    messages: Annotated[list, add]

def agent_node(state):
    # The agent "sees" state["messages"] — its working memory.
    # As the loop runs, messages grows each superstep.
    response = llm.invoke(state["messages"])
    return {"messages": [response]}

# THE PROBLEM: messages grows UNBOUNDED across the loop.
# Eventually it exceeds the model's context window. So you
# trim it — keep only the last K, or summarize older turns.`;

const LONG_TERM_CODE = `# LONG-TERM memory is the Store — cross-thread, cross-session.
from langgraph.store.memory import InMemoryStore

store = InMemoryStore()   # or Postgres/Redis store in prod

# Write a memory under a NAMESPACE (like a path).
store.put(
    namespace=("user", "alice", "preferences"),
    key="dietary",
    value={"text": "Alice is vegetarian."}
)

# Compile the graph WITH the store attached.
app = graph.compile(
    checkpointer=PostgresSaver(...),
    store=store,             # ← long-term memory layer
)

# Later — in a DIFFERENT thread — recall via semantic search:
results = store.search(
    namespace_prefix=("user", "alice"),
    query="what does alice eat?",   # vector similarity
)
# → returns ranked memories, even though they were written
#   in an entirely different conversation.`;

export default function MemoryPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={7}
        icon="🧠"
        title="Memory Management:"
        highlight="Short vs Long-Term"
        intro={
          <>
            The distinction beginners conflate.{" "}
            <span className="text-white/85">Short-term memory</span> is the
            agent&apos;s within-thread scratchpad, bounded by the context window.{" "}
            <span className="text-white/85">Long-term memory</span> is the
            cross-session Store — namespaced, searchable, persistent across all
            conversations.
          </>
        }
        badges={[
          { label: "Scratchpad", color: "cyan" },
          { label: "BaseStore", color: "emerald" },
          { label: "Vector Search", color: "violet" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§7.0" color="violet">
            The Two Memory Systems
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Working memory vs remembering across lifetimes
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                LangGraph has <strong className="text-white/90">two entirely
                separate memory systems</strong>, and confusing them is the #1
                beginner mistake. <strong className="text-white/90">Short-term
                memory</strong> is the agent&apos;s{" "}
                <em>working scratchpad</em> — the{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  messages
                </code>{" "}
                list held in the current thread&apos;s checkpoint state. It is
                what the agent actually &ldquo;sees&rdquo; each turn, it lives
                only for the duration of this one conversation, and it is{" "}
                <em>bounded by the model&apos;s context window</em>.{" "}
                <strong className="text-white/90">Long-term memory</strong> is
                the <strong className="text-white/90">Store</strong> — a separate
                persistence layer that survives across{" "}
                <em>different threads and sessions</em>, organized by{" "}
                <strong className="text-white/90">namespaces</strong> (hierarchical
                paths like{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  (&ldquo;user&rdquo;,&nbsp;&ldquo;alice&rdquo;,&nbsp;&ldquo;preferences&rdquo;)
                </code>
                ) and searchable by{" "}
                <strong className="text-white/90">semantic (vector)
                similarity</strong>. One is &ldquo;recall what we said in this
                chat&rdquo;; the other is &ldquo;remember this user across every
                chat, forever.&rdquo;
              </p>
            }
            why={
              <p>
                Because they solve different problems and have different limits.
                Short-term memory is <em>fast and free</em> (it&apos;s just state),
                but it is <strong className="text-white/90">ephemeral and
                bounded</strong> — close the thread, or run too many turns, and
                it&apos;s gone or overflowing the context window. An agent that
                only has short-term memory starts every conversation with{" "}
                <em>amnesia</em>, forcing you to re-explain everything. Long-term
                memory fixes that by persisting salient facts to a store that
                every future thread can query — so the agent{" "}
                <em>remembers your dietary preferences, your timezone, your
                ongoing projects</em> without you restating them. But long-term
                memory is <strong className="text-white/90">not free</strong>: it
                requires embedding generation, vector storage, and careful{" "}
                <em>namespace isolation</em> to prevent one user&apos;s memories
                leaking into another&apos;s results. The separation lets each
                system be optimized for its job: the scratchpad for immediate
                reasoning context, the store for durable, recallable knowledge.
              </p>
            }
            backstory={
              <p>
                Cognitive scientists have distinguished{" "}
                <strong className="text-white/90">working memory</strong> from{" "}
                <strong className="text-white/90">long-term memory</strong> since
                the 1960s (Atkinson &amp; Shiffrin&apos;s{" "}
                <em>multi-store model</em>, 1968). Working memory holds a few
                items active for seconds; long-term memory is a vast, organized
                store accessed by association. LangGraph mirrors this split
                almost exactly: the checkpoint state is the &ldquo;working
                memory&rdquo; (bounded, active, fast), and the Store is
                &ldquo;long-term memory&rdquo; (vast, associative, persistent).
                The Store&apos;s <strong className="text-white/90">semantic
                search</strong> is the AI equivalent of{" "}
                <em>retrieval-guided recall</em> — the same principle behind{" "}
                <strong className="text-white/90">RAG</strong> (Retrieval-Augmented
                Generation), where a query embedding retrieves the most relevant
                stored passages. LangGraph&apos;s innovation is folding this
                retrieval <em>into the agent&apos;s own memory loop</em>: the
                agent doesn&apos;t just retrieve documents, it retrieves{" "}
                <em>memories about you</em>, written by previous runs, scoped to
                your namespace. This is how a LangGraph agent achieves genuine
                personalization that persists across sessions.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  <strong>Short-term:</strong> it&apos;s automatic — the{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    messages
                  </code>{" "}
                  channel in your state. The challenge is{" "}
                  <em>managing</em> it: as the loop runs, messages grows
                  unbounded. You trim via a policy like keep-last-K, or summarize
                  older turns into a compact running summary. <strong>Long-term:</strong>{" "}
                  attach a{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    BaseStore
                  </code>{" "}
                  at compile time, write memories with{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    store.put(namespace, key, value)
                  </code>
                  , and recall them later with{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    store.search(namespace_prefix, query)
                  </code>{" "}
                  — even from a completely different thread. The store
                  auto-embeds text for vector search.
                </p>
                <CodeBlock code={LONG_TERM_CODE} caption="Short-term = state. Long-term = the Store, with namespaces + semantic search." />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET 1: WINDOW VISUALIZER ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§7.1" color="cyan">
            Interactive · Short-Term Memory Window
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The scratchpad overflows without trimming
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            This is a single conversation&apos;s{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              messages
            </code>{" "}
            channel across 12 turns. Slide the{" "}
            <span className="text-cyan-300">window size K</span> and watch older
            messages get <span className="text-amber-300">evicted</span> to fit
            the token budget. Push K too high and the budget{" "}
            <span className="text-rose-300">overflows</span> — the agent loses
            context (or crashes).
          </p>
        </Reveal>
        <div className="mt-6">
          <MemoryWindowVisualizer />
        </div>
      </section>

      {/* ===================== WIDGET 2: STORE EXPLORER ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§7.2" color="emerald">
            Interactive · The Long-Term Store
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Semantic recall across threads
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Six memories live in the store, spread across namespaces. Click a
            query and watch the store rank memories by{" "}
            <span className="text-emerald-300">vector similarity</span> — with{" "}
            <span className="text-amber-300">namespace scoping</span> boosting
            Alice&apos;s memories over Bob&apos;s or org policies. This is how the
            agent recalls facts written in entirely different conversations.
          </p>
        </Reveal>
        <div className="mt-6">
          <StoreExplorer />
        </div>
      </section>

      {/* ===================== COMPARISON ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§7.3" color="violet">
            Side by Side
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Short-term vs long-term, at a glance
          </h2>
        </Reveal>
        <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
          <div className="grid grid-cols-3 border-b border-white/8 bg-white/[0.03] px-4 py-2.5 font-mono text-[0.6rem] uppercase tracking-widest text-white/40">
            <span>Property</span>
            <span className="text-cyan-300">Short-Term</span>
            <span className="text-emerald-300">Long-Term (Store)</span>
          </div>
          {[
            ["Scope", "single thread", "all threads / sessions"],
            ["Lives in", "checkpoint state", "separate BaseStore"],
            ["Access", "direct (state[\"messages\"])", "search(namespace, query)"],
            ["Bounded by", "context window (tokens)", "storage capacity"],
            ["Survives restart?", "via checkpoint", "always (persistent)"],
            ["Cost", "free (it's state)", "embeddings + vector store"],
          ].map((row, i) => (
            <div
              key={i}
              className={`grid grid-cols-3 gap-2 px-4 py-2.5 text-[0.78rem] ${
                i % 2 === 0 ? "bg-white/[0.01]" : ""
              }`}
            >
              <span className="font-mono text-white/50">{row[0]}</span>
              <span className="text-white/75">{row[1]}</span>
              <span className="text-white/75">{row[2]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ===================== MATH ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§7.4" color="emerald">
            The Memory Math
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Two budgets, two policies
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <MathEq
            expr="W ≥ m + t + r"
            label="SHORT-TERM TOKEN BUDGET"
            color="cyan"
            plain="The model's context window W must be at least the memory window m (messages) plus tool output budget t plus a reserved reply buffer r. Overflow causes silent truncation or a crash."
          />
          <MathEq
            expr="score(q, m) = cos( emb(q), emb(m) )"
            label="LONG-TERM SEMANTIC SIMILARITY"
            color="emerald"
            plain="The Store ranks a memory m against a query q by the cosine similarity of their embeddings. Closer in vector space = more semantically relevant = higher rank."
          />
        </div>
        <Reveal>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/50">
            The short-term policy answers &ldquo;how much can I keep
            active?&rdquo; The long-term policy answers &ldquo;which stored
            memories are most relevant right now?&rdquo; Together they give the
            agent bounded working memory plus unbounded recall.
          </p>
        </Reveal>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§7.5" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The memory mental model
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { n: "01", t: "Short-term = state", d: "The messages channel IS short-term memory. It's free and automatic, but bounded by the context window and lost when the thread ends." },
            { n: "02", t: "Long-term = the Store", d: "A separate BaseStore persists facts across threads via namespaces + vector search. It survives restarts and powers personalization." },
            { n: "03", t: "Trim or summarize", d: "Unbounded messages will overflow. Either keep-last-K or summarize older turns into a compact running summary string." },
            { n: "04", t: "Namespaces prevent leakage", d: "Scope store queries by namespace prefix so Alice's memories never leak into Bob's results. This is the multi-tenant isolation primitive." },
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
        <div className="mt-16 overflow-hidden rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-emerald-400/[0.06] to-violet-500/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-emerald-300">
            ✅ Phase 07 of 12 — Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            The agent remembers. Now make many agents cooperate.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 08 reveals{" "}
            <span className="text-white/80">multi-agent orchestration
            topologies</span> — supervisor, hierarchical, and swarm, and the
            trade-offs in coupling, latency, and failure blast-radius.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
