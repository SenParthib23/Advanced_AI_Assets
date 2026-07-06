import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { ConvergenceSimulator } from "@/components/widgets/ConvergenceSimulator";

const CUSTOM_REDUCER_CODE = `from typing import Annotated
from operator import add

# --- Built-in reducers -------------------------------------------------

messages: Annotated[list, add]      # append: old + new
counter:  int                       # default: last-writer-wins

# --- CUSTOM reducer: deduplicate by document id ------------------------

def dedup_by_id(left: list[dict], right: list[dict]) -> list[dict]:
    """Merge two doc lists, keeping the FIRST occurrence of each id.
    Idempotent + commutative + associative -> safe on fan-out."""
    by_id = {d["id"]: d for d in left}
    for d in right:
        by_id.setdefault(d["id"], d)   # never overwrite an existing id
    return list(by_id.values())

documents: Annotated[list[dict], dedup_by_id]

# --- CUSTOM reducer: take the max (monotonic counter) ------------------

def take_max(left: int, right: int) -> int:
    return max(left, right)

retry_count: Annotated[int, take_max]`;

const FANOUT_CODE = `# A conditional edge can return a LIST of nodes -> fan-out (parallel).

def route(state):
    # BOTH tools run in the SAME superstep -> two branches
    return ["web_search", "db_lookup"]

graph.add_conditional_edges("agent", route)

# At the barrier, web_search and db_lookup each write "documents".
# Because "documents" uses dedup_by_id (commutative + associative),
# the order they finish in does NOT change the final set.
# Had it used last-writer-wins, you'd get a flaky, order-dependent bug.`;

export default function ReducersPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={4}
        icon="➕"
        title="Reducers, Convergence &"
        highlight="State Algebra"
        intro={
          <>
            The functional heart of multi-agent correctness. When parallel
            branches write the same channel, a{" "}
            <span className="text-white/85">reducer</span> must deterministically
            merge them — and the laws of <span className="text-white/85">
            algebra</span> decide whether the result is reliable or flaky.
          </>
        }
        badges={[
          { label: "Associativity", color: "emerald" },
          { label: "Commutativity", color: "cyan" },
          { label: "Custom Reducers", color: "violet" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§4.0" color="violet">
            The Merge Function
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            A reducer is a pure, two-argument merge function
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                A <strong className="text-white/90">reducer</strong> is the
                function attached to a state channel that defines how a new value
                combines with the old. It takes exactly two arguments — the{" "}
                <em>existing</em> channel value and the{" "}
                <em>incoming</em> update value — and returns the merged result.
                For a <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">messages</code>{" "}
                channel, the reducer is{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  operator.add
                </code>
                , so the merge is just list concatenation: old + new. For a plain
                counter with no annotation, the reducer is the{" "}
                <em>default</em> one — last-writer-wins — which simply returns
                the new value and discards the old. The power is that you can
                supply your <strong className="text-white/90">own</strong>{" "}
                function for any channel: deduplicate by id, take the max, merge
                two priority maps, or run a full CRDT (conflict-free replicated
                data type) merge.
              </p>
            }
            why={
              <p>
                Because the moment your graph{" "}
                <strong className="text-white/90">fans out</strong> — and every
                non-trivial multi-agent system does — two branches will write to
                the same channel in the same superstep. The question{" "}
                <em>“whose write survives?”</em> is no longer academic: it
                determines whether your agent is correct. A well-chosen reducer
                turns a potential race condition into a{" "}
                <strong className="text-white/90">deterministic, order-independent
                merge</strong>. A poorly-chosen one (like last-writer-wins on a
                shared accumulator) makes the final state depend on{" "}
                <em>which branch happened to finish first</em> — and since
                branch timing varies with network latency and model response
                times, you get <strong className="text-white/90">flaky,
                impossible-to-reproduce bugs</strong>: the same input sometimes
                yields the right answer and sometimes the wrong one. The reducer
                is your defense. Picking it deliberately is the difference
                between an agent that is correct by construction and one that
                passes tests but fails in production.
              </p>
            }
            backstory={
              <p>
                The idea of a merge function predates LangGraph by decades. It is
                the same concept as a <strong className="text-white/90">monoid
                operation</strong> in algebra — a binary operation that is
                associative (so grouping doesn&apos;t matter) and has an identity
                element. Functional programmers know it from{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  reduce
                </code>
                /
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  fold
                </code>
                , the MapReduce <em>combiner</em> is a monoid merge, and
                CRDTs — used in collaborative editors like Google Docs and
                Yjs — are built entirely on commutative-associative merge
                functions so that concurrent edits converge regardless of order.
                LangGraph&apos;s contribution is folding this idea into agent
                <em> state</em>: by borrowing{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  Annotated[T, reducer]
                </code>{" "}
                from Python&apos;s typing system, it lets you{" "}
                <em>declare the algebraic properties of each state field</em>{" "}
                statically, the same way CRDTs let collaborative apps declare how
                concurrent edits merge. The Pregel channel-reduction barrier
                (Phase 3) is exactly where these monoid merges are applied.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  You write a reducer as a plain Python function{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    (left, right) -&gt; merged
                  </code>{" "}
                  and attach it via{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    Annotated
                  </code>
                  . For fan-out safety, the function should be{" "}
                  <strong className="text-white/90">commutative</strong> (
                  <code className="font-mono text-[0.72rem]">f(a,b)=f(b,a)</code>)
                  and <strong className="text-white/90">associative</strong> (
                  <code className="font-mono text-[0.72rem]">f(f(a,b),c)=f(a,f(b,c))</code>).
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">operator.add</code>{" "}
                  on lists satisfies both — order of the two branches doesn&apos;t
                  change the final set. A custom{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    dedup_by_id
                  </code>{" "}
                  that unions by id is also commutative+associative. But{" "}
                  last-writer-wins is <em>neither</em> — so never use it on a
                  channel that two parallel branches touch.
                </p>
                <CodeBlock code={CUSTOM_REDUCER_CODE} caption="Built-in operator.add, the default last-writer-wins, and two custom commutative reducers." />
                <MathEq
                  expr="reduce(reduce(S, Uα), Uβ) = reduce(reduce(S, Uβ), Uα)"
                  label="THE CONVERGENCE INVARIANT"
                  color="emerald"
                  plain="Merging branch α first then β must yield the same state as merging β first then α. If your reducer satisfies this, parallel branches are order-independent and the graph is deterministic. If it doesn't, you have a latent concurrency bug."
                />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET: CONVERGENCE SIMULATOR ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§4.1" color="cyan">
            Interactive · Parallel-Branch Convergence
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Does your reducer survive a fan-out?
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Two branches (<span className="text-cyan-300">α</span> and{" "}
            <span className="text-violet-300">β</span>) both write the same
            channel. The left and right columns merge them in{" "}
            <em>opposite orders</em>. Switch the reducer and watch the verdict
            flip: <span className="text-emerald-300">commutative</span> reducers
            stay deterministic;{" "}
            <span className="text-amber-300">last-writer-wins</span> breaks
            apart. This is the exact bug that makes agents flaky in production.
          </p>
        </Reveal>
        <div className="mt-6">
          <ConvergenceSimulator />
        </div>
      </section>

      {/* ===================== REDUCER TAXONOMY ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§4.2" color="violet">
            The Reducer Taxonomy
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Four families, four contracts
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            {
              t: "Accumulators",
              r: "operator.add",
              c: "emerald" as const,
              d: "List/string concatenation. Monotonically grows. Commutative+associative, so fan-out safe. Use for messages, tool results, retrieved docs.",
              ok: true,
            },
            {
              t: "Last-Writer-Wins",
              r: "default",
              c: "amber" as const,
              d: "Newest value replaces the old. Simple, but NOT commutative — final value depends on which branch finishes last. Safe only on single-writer channels.",
              ok: false,
            },
            {
              t: "Monotonic / Max",
              r: "take_max, min",
              c: "violet" as const,
              d: "Keep the larger/smaller value. Mathematically commutative and associative. Perfect for retry counters and high-water marks that must never go backwards.",
              ok: true,
            },
            {
              t: "Set-Union / Dedup",
              r: "dedup_by_id",
              c: "cyan" as const,
              d: "Append but skip duplicates by key. Set-union semantics. Order-independent as long as keys are unique — the CRDT-flavored merge for document pools.",
              ok: true,
            },
          ].map((r, i) => (
            <Reveal key={r.t} delay={i * 0.04}>
              <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">{r.t}</h3>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[0.58rem] ${
                      r.ok
                        ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                        : "border-rose-400/30 bg-rose-400/10 text-rose-200"
                    }`}
                  >
                    {r.ok ? "fan-out safe" : "single-writer only"}
                  </span>
                </div>
                <div className="mt-2 font-mono text-[0.72rem] text-white/45">
                  {r.r}
                </div>
                <p className="mt-2 text-[0.82rem] leading-relaxed text-white/55">
                  {r.d}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== FAN-OUT CODE ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§4.3" color="amber">
            Where Convergence Matters Most · The Fan-Out
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            A conditional edge can return a list — that is parallelism
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            When{" "}
            <code className="rounded bg-white/8 px-1 py-0.5 font-mono text-[0.72rem]">
              add_conditional_edges
            </code>{" "}
            returns a list of node names, all of them run in the{" "}
            <em>same</em> superstep as parallel branches. Every branch writes to
            the shared state at the barrier — and this is precisely where the
            convergence invariant is tested. The code below shows the pattern,
            and why the reducer choice is load-bearing.
          </p>
        </Reveal>
        <div className="mt-6">
          <CodeBlock code={FANOUT_CODE} caption="Returning a list from a conditional edge = parallel branches = the convergence invariant under load." />
        </div>
      </section>

      {/* ===================== MATH ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§4.4" color="emerald">
            The Algebra, Made Explicit
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Two laws that buy you determinism for free
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <MathEq
            expr="f(a, b) = f(b, a)"
            label="COMMUTATIVITY"
            color="cyan"
            plain="Merging update a into b gives the same result as merging b into a. Guarantees the final state is identical regardless of which parallel branch arrives at the barrier first."
          />
          <MathEq
            expr="f(f(a, b), c) = f(a, f(b, c))"
            label="ASSOCIATIVITY"
            color="emerald"
            plain="Grouping doesn't matter. Merging a and b first, then c, equals merging b and c first, then a. This is what lets the engine reduce N branches in any tree-shaped order and get one consistent answer."
          />
        </div>
        <Reveal>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/50">
            Together these two laws make a channel a{" "}
            <strong className="text-white/75">commutative monoid</strong> — the
            same algebraic structure CRDTs use to guarantee that concurrent edits
            in a shared document always converge to the same final state. When
            your reducer satisfies both, parallel multi-agent execution becomes
            <em> correct by construction</em>.
          </p>
        </Reveal>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§4.5" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The reducer rules of thumb
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { n: "01", t: "Default ≠ safe", d: "No annotation means last-writer-wins. Fine for single-writer scalar fields, a landmine on anything two branches touch." },
            { n: "02", t: "Accumulators need operator.add", d: "Anything that should grow across the loop (messages, docs, results) must annotate with add or it gets clobbered each step." },
            { n: "03", t: "Fan-out demands commutativity", d: "If a conditional edge returns multiple nodes, every shared channel needs a commutative+associative reducer — or accept non-determinism." },
            { n: "04", t: "Custom reducers are cheap insurance", d: "A 4-line dedup_by_id or take_max converts a flaky fan-out into a provably-convergent one. Write the algebra, not the bug." },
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
        <div className="mt-16 overflow-hidden rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-emerald-400/[0.06] to-cyan-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-emerald-300">
            ✅ Phase 04 of 12 — Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            Merges are provably correct. Now make them permanent.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 05 cracks open{" "}
            <span className="text-white/80">checkpointing &amp; state recovery</span>
            {" "}— the durable snapshots that let a graph rewind, branch, and
            deterministically replay any superstep in its history.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
