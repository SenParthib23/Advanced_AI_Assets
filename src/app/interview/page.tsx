"use client";

import {
  Reveal,
  SectionLabel,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { InterviewPanel } from "@/components/widgets/InterviewPanel";
import { QUESTIONS, DIFFICULTY_META } from "@/lib/interviewQuestions";
import { motion } from "framer-motion";

export default function InterviewPage() {
  const seniorCount = QUESTIONS.filter((q) => q.difficulty === "senior").length;
  const staffCount = QUESTIONS.filter((q) => q.difficulty === "staff").length;
  const principalCount = QUESTIONS.filter((q) => q.difficulty === "principal").length;

  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={12}
        icon="🎤"
        title="The Recruiter"
        highlight="Defense Panel"
        intro={
          <>
            The final boss. Ten hard, open-ended interview questions calibrated
            to <span className="text-white/85">15–18+ LPA senior depth</span> —
            each with a model answer, a deeper justification, and the exact
            &ldquo;differentiator&rdquo; that separates a good candidate from a
            great one.
          </>
        }
        badges={[
          { label: "10 Questions", color: "cyan" },
          { label: "Model Answers", color: "emerald" },
          { label: "Senior → Principal", color: "amber" },
        ]}
      />

      {/* difficulty summary */}
      <Reveal>
        <div className="mt-7 grid grid-cols-3 gap-3">
          {([
            { label: "Senior", count: seniorCount, color: "cyan" as const },
            { label: "Staff", count: staffCount, color: "violet" as const },
            { label: "Principal", count: principalCount, color: "amber" as const },
          ]).map((d) => (
            <div
              key={d.label}
              className="rounded-xl border border-white/8 bg-white/[0.02] p-4"
            >
              <div className={`font-mono text-2xl font-semibold ${
                d.color === "cyan" ? "text-cyan-300" : d.color === "violet" ? "text-violet-300" : "text-amber-300"
              }`}>
                {d.count}
              </div>
              <div className="mt-1 text-[0.65rem] uppercase tracking-wider text-white/40">
                {d.label}
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§12.0" color="amber">
            How to Use This Panel
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Don&apos;t memorize answers — internalize the mental models
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                This panel is a set of <strong className="text-white/90">ten
                open-ended interview questions</strong> that a senior or staff
                engineer would realistically face when interviewed on stateful
                multi-agent systems and LangGraph. Each question is paired with a
                structured model answer containing four layers: a{" "}
                <strong className="text-white/90">thesis</strong> (the answer in
                one breath — the headline you lead with), the{" "}
                <strong className="text-white/90">deeper justification</strong>
                (the points that prove you actually understand the mechanics), the{" "}
                <strong className="text-white/90">senior differentiator</strong>{" "}
                (the insight that separates a competent answer from an
                exceptional one), and an <strong className="text-white/90">anchor</strong>{" "}
                (a code snippet or formula that grounds the answer in something
                concrete).
              </p>
            }
            why={
              <p>
                Because at the senior level, interviews don&apos;t test whether
                you can recall an API — they test whether you can{" "}
                <em>reason about trade-offs under pressure</em>. A question like
                &ldquo;two branches produce different results&rdquo; isn&apos;t
                asking you to recite the reducer docs; it&apos;s testing whether
                you can <strong className="text-white/90">diagnose a concurrency
                bug from a vague symptom, identify the algebraic root cause, and
                prescribe a fix</strong>. The model answers here are calibrated to
                that depth: they don&apos;t just state the answer, they show the{" "}
                <em>chain of reasoning</em> that gets you there. And the
                differentiator layer is the secret weapon — it&apos;s the thing a
                staff engineer says that makes the interviewer think{" "}
                <em>&ldquo;this person has shipped this in production.&rdquo;</em>
              </p>
            }
            backstory={
              <p>
                The four-layer answer structure (thesis → justification →
                differentiator → anchor) is borrowed from how{" "}
                <strong className="text-white/90">senior engineers actually
                communicate in design reviews</strong>. You open with the headline
                (the thesis — give them the answer immediately so they
                don&apos;t wonder where you&apos;re going). Then you build the
                case (the justification — the &ldquo;why&rdquo; behind the
                &ldquo;what&rdquo;). Then you add the nuance nobody else
                mentioned (the differentiator — this is where you earn the
                up-level). And you ground it in something verifiable (the anchor —
                a formula, a code pattern, a paper citation). This is the same
                structure used in{" "}
                <strong className="text-white/90">Amazon&apos;s six-pager
                narratives</strong> and{" "}
                <strong className="text-white/90">FAANG system-design interviews</strong>:
                claim, evidence, nuance, proof. Memorizing answers fails because
                the questions get rephrased. Internalizing the structure means you
                can answer <em>any</em> variant.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  Browse the ten questions below. Click any to expand its full
                  four-layer model answer. Filter by difficulty (Senior / Staff /
                  Principal) to match your target level. Practice by{" "}
                  <em>covering the answer and attempting your own thesis first</em>,
                  then compare. The goal is not to reproduce these words —
                  it&apos;s to absorb the mental models so deeply that the right
                  reasoning emerges naturally when you&apos;re asked.
                </p>
                <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
                  <div className="font-mono text-[0.58rem] uppercase tracking-widest text-white/35">
                    the four answer layers
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge color="cyan">🎯 thesis</Badge>
                    <Badge color="slate">⚙️ justification</Badge>
                    <Badge color="amber">⭐ differentiator</Badge>
                    <Badge color="emerald">🧷 anchor</Badge>
                  </div>
                </div>
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET: INTERVIEW PANEL ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§12.1" color="cyan">
            The Questions
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Ten defenses, ten depths
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Click any question to expand its full model answer — the{" "}
            <span className="text-cyan-300">thesis</span>, the{" "}
            <span className="text-white/70">deeper justification</span>, the{" "}
            <span className="text-amber-300">senior differentiator</span>, and a
            concrete <span className="text-emerald-300">anchor</span>. Filter by
            level to match your target.
          </p>
        </Reveal>
        <div className="mt-6">
          <InterviewPanel />
        </div>
      </section>

      {/* ===================== GRAND FINALE ===================== */}
      <Reveal>
        <div className="relative mt-20 overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.08] via-violet-500/[0.06] to-emerald-400/[0.08] p-10 text-center">
          {/* animated rings */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.3, 1], opacity: [0.15, 0, 0.15] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="h-64 w-64 rounded-full border border-cyan-400/30"
            />
            <motion.div
              animate={{ scale: [1, 1.5, 1], opacity: [0.1, 0, 0.1] }}
              transition={{ duration: 4, repeat: Infinity, delay: 1 }}
              className="absolute h-64 w-64 rounded-full border border-violet-400/30"
            />
          </div>

          <div className="relative">
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              whileInView={{ scale: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", damping: 12, stiffness: 200 }}
              className="mx-auto text-6xl"
            >
              🏆
            </motion.div>
            <p className="mt-5 font-mono text-[0.7rem] uppercase tracking-[0.25em] text-cyan-300">
              All 12 Phases Complete
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="text-gradient">You&apos;ve mastered the engine.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/60">
              You started with a flat dict and a while-loop. You now understand
              cyclic superstep execution, channel-reducer algebra, durable
              checkpointing, human-in-the-loop interrupts, the short/long-term
              memory split, orchestration topologies, streaming observability —
              and exactly how each one fails in production. That&apos;s not a
              tutorial. That&apos;s{" "}
              <span className="text-white/85">senior depth</span>.
            </p>

            <div className="mx-auto mt-8 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { v: "8", l: "Core Concepts" },
                { v: "10", l: "Interactive Widgets" },
                { v: "8", l: "Failure Modes" },
                { v: "10", l: "Interview Qs" },
              ].map((s, i) => (
                <motion.div
                  key={s.l}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="font-mono text-xl font-semibold text-white">{s.v}</div>
                  <div className="mt-0.5 text-[0.6rem] uppercase tracking-wider text-white/40">{s.l}</div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8">
              <a
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-6 py-3 font-mono text-sm text-cyan-200 transition hover:bg-cyan-400/20"
              >
                ↩ Return to the Primer
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
