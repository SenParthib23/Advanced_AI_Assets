import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { CognitiveSandbox } from "@/components/widgets/CognitiveSandbox";

const COST_MODEL_CODE = `# The sandbox's cost model in plain Python:

COST_PER_LLM_CALL = 0.012      # $ per agent reasoning call
COST_PER_TOOL_CALL = 0.002     # $ per tool execution
TOOL_CALL_PROB = 0.7           # avg: 70% of supersteps call a tool
AVG_TOKENS_PER_MSG = 45        # avg tokens per message

# Given params:
recursion_limit = R            # the wall
window_size_K   = K            # short-term memory window
token_budget    = W            # context allocation

# Worst-case cost = every superstep does a full LLM + tool call:
worst_case_cost = R * 0.012 + (R * 0.7) * 0.002

# Overflow risk = window tokens vs budget:
utilization = (K * 45) / W     # > 1.0 → silent truncation or crash`;

export default function SandboxPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={10}
        icon="🎛️"
        title="Cognitive Sandbox —"
        highlight="The Multi-Variable Playground"
        intro={
          <>
            Stop reading, start tuning. Drag the sliders to adjust the three
            load-bearing parameters of a stateful agent and watch the risk &amp;
            cost metrics recompute in real time. Feel the trade-offs.
          </>
        }
        badges={[
          { label: "3 Live Sliders", color: "cyan" },
          { label: "Real-Time Metrics", color: "emerald" },
          { label: "Presets", color: "amber" },
        ]}
      />

      {/* ===================== FEYNMAN (compact) ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§10.0" color="emerald">
            Why This Playground Exists
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Three knobs, three tensions
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Every design decision in LangGraph is a trade-off between capability,
            cost, and safety. This sandbox makes those trade-offs{" "}
            <em>tangible</em>. Adjust the parameters and watch the consequences
            ripple through the metrics in real time.
          </p>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                This is a live, interactive model of the three parameters that
                most determine a stateful agent&apos;s behavior: the{" "}
                <strong className="text-white/90">recursion limit</strong> (how
                many supersteps the agent may run), the{" "}
                <strong className="text-white/90">memory window size</strong> K
                (how many messages it retains in short-term memory), and the{" "}
                <strong className="text-white/90">context token
                allocation</strong> (the budget for the window + tools + reply).
                As you move each slider, a deterministic cost-and-risk model
                recomputes the worst-case cost, context overflow probability, and
                loop-runaway risk — translating abstract parameters into concrete
                production consequences.
              </p>
            }
            why={
              <p>
                Because these numbers{" "}
                <strong className="text-white/90">cannot be set by guesswork</strong>.
                A recursion limit too high risks runaway loops and unbounded
                spend; too low and a complex task gets cut off before the agent
                finishes. A memory window too large overflows the context and
                crashes the run; too small and the agent forgets crucial early
                context, degrading answer quality. The sandbox lets you{" "}
                <em>feel the tension</em> before you ship: you see exactly when
                the configuration flips from green to amber to red, and you read
                a recommendation explaining why. It builds the{" "}
                <strong className="text-white/90">intuition</strong> that
                separates an engineer who configures LangGraph by copying a
                tutorial from one who tunes it deliberately.
              </p>
            }
            backstory={
              <p>
                The practice of exposing a system&apos;s internal trade-offs
                through an interactive knob panel has deep roots. <strong className="text-white/90">
                Flight simulators</strong> let pilots feel stall and
                overcorrection before flying real planes. <strong className="text-white/90">
                Game engine profilers</strong> expose frame-budget trade-offs
                (poly count vs shadow quality vs draw calls) so developers tune
                by feel. <strong className="text-white/90">Cloud cost
                calculators</strong> (AWS, Stripe) let you drag instance size and
                traffic sliders to see the bill. This sandbox is the same idea
                applied to agent engineering: make the invisible parameters
                <em> tactile</em>. The cost model itself follows{" "}
                <strong className="text-white/90">capacity-planning math</strong>{" "}
                — worst-case analysis (what happens if every superstep maxes out)
                combined with probabilistic estimation (the agent probably
                terminates ~60% of the way through). This is the same reasoning
                SREs use for load testing: plan for the worst, estimate the
                typical.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  The model is a pure function:{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    metrics = f(recursion, windowK, tokenBudget)
                  </code>
                  . Worst-case cost sums every superstep&apos;s LLM call ($0.012)
                  and tool call ($0.002 at 70% probability). Context overflow
                  compares the window&apos;s token count (K × 45) against the
                  budget. Loop-runaway risk scales with the recursion limit. Move
                  any slider and the function re-evaluates instantly, updating
                  the verdict banner, metric cards, risk gauges, and
                  recommendations.
                </p>
                <CodeBlock code={COST_MODEL_CODE} caption="The deterministic cost-and-risk model behind every slider movement." />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== THE SANDBOX ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§10.1" color="cyan">
            Live · The Control Panel
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Tune the agent, watch the consequences
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Drag the three sliders on the left. The metrics on the right
            recompute instantly. Try the{" "}
            <span className="text-rose-300">dangerous</span> preset to see the red
            zone, then dial it back to safe.
          </p>
        </Reveal>
        <div className="mt-6">
          <CognitiveSandbox />
        </div>
      </section>

      {/* ===================== THE PARAMETER MAP ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§10.2" color="violet">
            The Parameter Map
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            What each knob actually controls
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: "🔄",
              t: "Recursion Limit",
              c: "violet" as const,
              low: "Task cut off before finishing",
              high: "Runaway loop risk + unbounded cost",
              sweet: "15–30 for most tasks",
            },
            {
              icon: "🪟",
              t: "Memory Window (K)",
              c: "cyan" as const,
              low: "Forgets crucial early context",
              high: "Context overflow → truncation/crash",
              sweet: "6–12 messages typically",
            },
            {
              icon: "💰",
              t: "Token Budget",
              c: "emerald" as const,
              low: "Insufficient context for reasoning",
              high: "Wasted allocation, higher cost",
              sweet: "2000–8000 depending on model",
            },
          ].map((p, i) => (
            <Reveal key={p.t} delay={i * 0.04}>
              <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{p.icon}</span>
                  <h3 className="text-sm font-semibold text-white">{p.t}</h3>
                </div>
                <div className="mt-3 space-y-2 text-[0.78rem]">
                  <div className="rounded-lg border border-rose-400/15 bg-rose-400/[0.03] px-3 py-1.5">
                    <span className="font-mono text-[0.58rem] uppercase tracking-widest text-rose-300/70">
                      too low
                    </span>
                    <p className="mt-0.5 text-white/55">{p.low}</p>
                  </div>
                  <div className="rounded-lg border border-rose-400/15 bg-rose-400/[0.03] px-3 py-1.5">
                    <span className="font-mono text-[0.58rem] uppercase tracking-widest text-rose-300/70">
                      too high
                    </span>
                    <p className="mt-0.5 text-white/55">{p.high}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.04] px-3 py-1.5">
                    <span className="font-mono text-[0.58rem] uppercase tracking-widest text-emerald-300/80">
                      sweet spot
                    </span>
                    <p className="mt-0.5 text-white/70">{p.sweet}</p>
          </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== MATH ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§10.3" color="emerald">
            The Governing Equations
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Three equations, three sliders
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <MathEq
            expr="cost = R · c_llm + R · p_tool · c_tool"
            label="WORST-CASE COST"
            color="amber"
            plain="Worst-case spend scales linearly with the recursion limit R: each superstep costs one LLM call (c_llm) plus, with probability p_tool, one tool call (c_tool)."
          />
          <MathEq
            expr="W ≥ m + t + r"
            label="CONTEXT BUDGET"
            color="cyan"
            plain="The token budget W must cover the memory window m, tool output t, and reply buffer r. When the window (K × avg tokens) exceeds W, the agent overflows."
          />
          <MathEq
            expr="executions ≤ R"
            label="TERMINATION"
            color="rose"
            plain="No matter how tangled the cycle, the engine never runs more than R supersteps. R is the wall that converts an unbounded loop into a guaranteed-to-halt computation."
          />
        </div>
      </section>

      {/* ===================== FOOTER CTA ===================== */}
      <Reveal>
        <div className="mt-16 overflow-hidden rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-emerald-400/[0.06] to-amber-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-emerald-300">
            ✅ Phase 10 of 12 — Cognitive Sandbox Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            You&apos;ve felt the trade-offs. Now learn to survive the failures.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 11 maps{" "}
            <span className="text-white/80">8 production failure modes</span> to
            their architectural mitigation patterns — the defense playbook for
            shipping stateful agents.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
