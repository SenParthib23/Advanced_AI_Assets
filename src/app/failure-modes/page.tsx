import {
  Reveal,
  SectionLabel,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { FailureModeExplorer } from "@/components/widgets/FailureModeExplorer";
import { FAILURE_MODES, SEVERITY_META } from "@/lib/failureModes";

export default function FailureModesPage() {
  const criticalCount = FAILURE_MODES.filter((f) => f.severity === "critical").length;
  const highCount = FAILURE_MODES.filter((f) => f.severity === "high").length;

  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={11}
        icon="🛡️"
        title="Production Failure Modes &"
        highlight="Architectural Mitigation"
        intro={
          <>
            The defense playbook. Eight ways a stateful multi-agent system breaks
            in production — each mapped from <span className="text-white/85">
            symptom</span> to <span className="text-white/85">root cause</span> to
            a concrete <span className="text-white/85">mitigation pattern</span>.
          </>
        }
        badges={[
          { label: "8 Failure Modes", color: "rose" },
          { label: "Symptom → Fix", color: "cyan" },
          { label: "Production-Grade", color: "amber" },
        ]}
      />

      {/* severity summary */}
      <Reveal>
        <div className="mt-7 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.03] p-4">
            <div className="font-mono text-2xl font-semibold text-rose-300">{criticalCount}</div>
            <div className="mt-1 text-[0.65rem] uppercase tracking-wider text-white/40">Critical</div>
            <div className="mt-0.5 text-[0.62rem] text-white/35">data loss / privacy</div>
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.03] p-4">
            <div className="font-mono text-2xl font-semibold text-amber-300">{highCount}</div>
            <div className="mt-1 text-[0.65rem] uppercase tracking-wider text-white/40">High</div>
            <div className="mt-0.5 text-[0.62rem] text-white/35">correctness / stability</div>
          </div>
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/[0.03] p-4">
            <div className="font-mono text-2xl font-semibold text-cyan-300">{FAILURE_MODES.length - criticalCount - highCount}</div>
            <div className="mt-1 text-[0.65rem] uppercase tracking-wider text-white/40">Medium</div>
            <div className="mt-0.5 text-[0.62rem] text-white/35">performance / UX</div>
          </div>
        </div>
      </Reveal>

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§11.0" color="amber">
            The Defense Mindset
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Every powerful mechanism has a failure mode
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                This module is a catalog of the{" "}
                <strong className="text-white/90">eight failure modes that most
                commonly break stateful multi-agent systems in production</strong>{" "}
                — and the architectural pattern that mitigates each one. Each
                failure is presented as a triad: the{" "}
                <strong className="text-white/90">symptom</strong> (what you
                observe going wrong), the{" "}
                <strong className="text-white/90">root cause</strong> (the
                underlying mechanical reason), and the{" "}
                <strong className="text-white/90">mitigation</strong> (the
                concrete design or code change that prevents it). These are not
                theoretical — every one of them has caused real production
                incidents. They span five categories: control flow (loops that
                don&apos;t terminate, swarms that deadlock), memory (context
                overflow, namespace leaks), persistence (serialization corruption,
                cold-start latency), concurrency (write races), and recovery
                (broken replay determinism).
              </p>
            }
            why={
              <p>
                Because LangGraph&apos;s power — cyclic execution, parallel
                fan-out, durable state, cross-session memory — is exactly what
                creates these failure surfaces.{" "}
                <strong className="text-white/90">Cycles enable infinite
                loops.</strong> <strong className="text-white/90">Parallel
                fan-out enables write races.</strong>{" "}
                <strong className="text-white/90">Durable state enables
                serialization corruption.</strong>{" "}
                <strong className="text-white/90">Cross-session memory enables
                data leakage.</strong> Every feature you learned in Phases 2–9 has
                a dark twin: a way it can fail when misconfigured or pushed past
                its limits. Knowing these failure modes{" "}
                <em>before</em> you ship is the difference between an engineer who
                builds a demo and one who builds a reliable system. The mitigation
                for each is almost always a small, deliberate design choice made
                early — a reducer chosen correctly, a namespace scoped properly, a
                termination condition made robust. This module turns hindsight
                into foresight.
              </p>
            }
            backstory={
              <p>
                The discipline of cataloging failure modes has deep roots in
                systems engineering. <strong className="text-white/90">Chaos
                engineering</strong> (Netflix&apos;s Chaos Monkey, 2011)
                deliberately injects failures to find weaknesses before users do.
                <strong className="text-white/90"> Site Reliability
                Engineering</strong> (Google&apos;s SRE book, 2016) formalized
                &ldquo;post-mortems&rdquo; — blameless analyses that trace an
                incident from symptom to root cause to action item. The{" "}
                <strong className="text-white/90">&ldquo;fallacies of distributed
                computing&rdquo;</strong> (Peter Deutsch, 1994) listed the
                assumptions that bite distributed systems — &ldquo;the network is
                reliable,&rdquo; &ldquo;latency is zero&rdquo; — and every one has
                an agent-system equivalent (&ldquo;the LLM is deterministic,&rdquo;
                &ldquo;state fits in memory&rdquo;). This module applies that same
                post-mortem discipline <em>proactively</em>: instead of waiting
                for an incident to teach you that non-commutative reducers cause
                flaky fan-outs, you learn it here, now, with the fix attached.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  Browse the eight cards below — click any to expand its full
                  symptom → root cause → mitigation triad plus a concrete fix
                  pattern. Filter by severity to prioritize. Each failure
                  references the deep-dive concept it relates to, so you can jump
                  back to the relevant phase. The pattern across all eight: the
                  fix is always to make the implicit explicit — declare the
                  reducer, scope the namespace, set the limit, ensure
                  determinism. Defense in LangGraph is{" "}
                  <strong className="text-white/90">declarative by design</strong>.
                </p>
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
                  <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/35">
                    the recurring mitigation themes
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge color="emerald">commutative reducers</Badge>
                    <Badge color="cyan">scoped namespaces</Badge>
                    <Badge color="violet">robust termination</Badge>
                    <Badge color="amber">serializable state</Badge>
                    <Badge color="rose">deterministic nodes</Badge>
                    <Badge color="cyan">bounded windows</Badge>
                  </div>
                </div>
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET: FAILURE MODE EXPLORER ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§11.1" color="rose">
            Interactive · The Failure Mode Explorer
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Eight failures, eight fixes
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Click any card to expand its full triad:{" "}
            <span className="text-rose-300">symptom</span> →{" "}
            <span className="text-amber-300">root cause</span> →{" "}
            <span className="text-emerald-300">mitigation</span>, plus a concrete
            code fix pattern. Filter by severity to triage.
          </p>
        </Reveal>
        <div className="mt-6">
          <FailureModeExplorer />
        </div>
      </section>

      {/* ===================== THE DEFENSE PRINCIPLES ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§11.2" color="emerald">
            The Five Defense Principles
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Distilled from all eight failures
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { n: "01", icon: "🛑", t: "Bound everything", d: "Every loop needs a recursion limit. Every memory needs a window. Every counter needs a cap. Unbounded = unbounded risk.", c: "violet" as const },
            { n: "02", icon: "🔗", t: "Scope all memory", d: "Never query the Store without a namespace prefix. Multi-tenant isolation is not optional — it's a privacy requirement.", c: "cyan" as const },
            { n: "03", icon: "⚖️", t: "Merge deterministically", d: "Every fan-out-shared channel needs a commutative+associative reducer. If two branches can touch it, the merge must be order-independent.", c: "emerald" as const },
            { n: "04", icon: "🎲", t: "Make nodes deterministic", d: "Temperature=0 for reproducibility, or cache outputs in state. Non-deterministic nodes break replay, debugging, and HITL resume.", c: "rose" as const },
            { n: "05", icon: "📦", t: "Keep state serializable", d: "Only primitives, dicts, lists, and messages in state. Never connections, handles, or blobs. The checkpointer must be able to save everything.", c: "amber" as const },
            { n: "06", icon: "📊", t: "Observe relentlessly", d: "Trace every run. Alert on near-limit recursion, high token utilization, and slow resumes. You can't fix what you can't see.", c: "cyan" as const },
          ].map((p, i) => (
            <Reveal key={p.n} delay={i * 0.04}>
              <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{p.icon}</span>
                  <span className="font-mono text-[0.58rem] text-white/25">{p.n}</span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-white">{p.t}</h3>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-white/55">{p.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== FOOTER CTA ===================== */}
      <Reveal>
        <div className="mt-16 overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-400/[0.06] to-rose-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-amber-300">
            ✅ Phase 11 of 12 — Failure Modes Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            You can now defend the architecture. Prove it.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 12 is the final boss:{" "}
            <span className="text-white/80">The Recruiter Defense Panel</span> —
            8+ hard interview questions with senior-grade model answers. Time to
            close the deal.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
