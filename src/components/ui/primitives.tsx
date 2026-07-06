"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

/* ============================================================
   Reusable UI primitives — used across all 12 phases.
   ============================================================ */

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

export function SectionLabel({
  index,
  children,
  color = "cyan",
}: {
  index?: string;
  children: ReactNode;
  color?: "cyan" | "violet" | "emerald" | "amber" | "rose";
}) {
  const dot = {
    cyan: "bg-cyan-400",
    violet: "bg-violet-400",
    emerald: "bg-emerald-400",
    amber: "bg-amber-400",
    rose: "bg-rose-400",
  }[color];
  return (
    <div className="flex items-center gap-3">
      {index && (
        <span className="font-mono text-xs text-white/30">{index}</span>
      )}
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <span className="font-mono text-[0.7rem] font-medium uppercase tracking-[0.22em] text-white/45">
        {children}
      </span>
    </div>
  );
}

export function GlassCard({
  children,
  className = "",
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`glass rounded-2xl ${hover ? "transition-all duration-300 hover:border-white/15 hover:bg-white/[0.06]" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  color = "cyan",
}: {
  children: ReactNode;
  color?: "cyan" | "violet" | "emerald" | "amber" | "rose" | "slate";
}) {
  const map = {
    cyan: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
    violet: "border-violet-400/30 bg-violet-400/10 text-violet-200",
    emerald: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    amber: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    rose: "border-rose-400/30 bg-rose-400/10 text-rose-200",
    slate: "border-white/15 bg-white/5 text-white/70",
  }[color];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[0.65rem] font-medium uppercase tracking-wider ${map}`}
    >
      {children}
    </span>
  );
}

export function CodeBlock({
  code,
  label = "python",
  caption,
}: {
  code: string;
  label?: string;
  caption?: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-ink-950/80">
      <div className="flex items-center justify-between border-b border-white/8 bg-white/[0.03] px-4 py-2">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
        </div>
        <span className="font-mono text-[0.65rem] uppercase tracking-widest text-white/35">
          {label}
        </span>
      </div>
      <pre className="overflow-x-auto px-4 py-4 text-[0.78rem] leading-relaxed">
        <code className="font-mono text-cyan-100/90">{highlight(code)}</code>
      </pre>
      {caption && (
        <div className="border-t border-white/8 px-4 py-2 font-mono text-[0.68rem] text-white/40">
          {caption}
        </div>
      )}
    </div>
  );
}

/** Lightweight Python-ish highlighter (no external deps). */
function highlight(code: string): ReactNode {
  const keywords =
    /\b(import|from|def|return|class|if|elif|else|for|while|in|not|and|or|None|True|False|async|await|with|as|lambda|yield|raise|try|except|finally)\b/;
  return code.split("\n").map((line, i) => {
    const parts: ReactNode[] = [];
    // comment split
    const [codePart, ...rest] = line.split("#");
    const comment = rest.length ? "#" + rest.join("#") : "";
    // tokenize code part
    const tokens = codePart.split(/(\s+|[(){}\[\],:]+)/);
    tokens.forEach((tok, j) => {
      if (keywords.test(tok)) {
        parts.push(
          <span key={j} className="text-violet-300">
            {tok}
          </span>,
        );
      } else if (/^["'].*["']$/.test(tok)) {
        parts.push(
          <span key={j} className="text-emerald-300">
            {tok}
          </span>,
        );
      } else if (/^@/.test(tok)) {
        parts.push(
          <span key={j} className="text-amber-300">
            {tok}
          </span>,
        );
      } else if (/^\d+$/.test(tok)) {
        parts.push(
          <span key={j} className="text-amber-200">
            {tok}
          </span>,
        );
      } else {
        parts.push(<span key={j}>{tok}</span>);
      }
    });
    if (comment) {
      parts.push(
        <span key="c" className="text-white/30 italic">
          {comment}
        </span>,
      );
    }
    return (
      <span key={i} className="block">
        {parts.length ? parts : "\u00A0"}
      </span>
    );
  });
}

export function MathEq({
  expr,
  label,
  plain,
  color = "cyan",
}: {
  expr: string;
  label?: string;
  plain: string;
  color?: "cyan" | "violet" | "emerald" | "amber" | "rose";
}) {
  const ring = {
    cyan: "border-cyan-400/25",
    violet: "border-violet-400/25",
    emerald: "border-emerald-400/25",
    amber: "border-amber-400/25",
    rose: "border-rose-400/25",
  }[color];
  return (
    <div className={`rounded-xl border ${ring} bg-white/[0.02] p-4`}>
      {label && (
        <div className="mb-2 font-mono text-[0.65rem] uppercase tracking-widest text-white/40">
          {label}
        </div>
      )}
      <div className="font-mono text-lg text-white/90">{expr}</div>
      <p className="mt-2 text-sm leading-relaxed text-white/55">
        <span className="font-mono text-white/40">→ </span>
        {plain}
      </p>
    </div>
  );
}

/** The canonical Feynman narrative block: What / Why / Backstory / How. */
export function FeynmanBlock({
  what,
  why,
  backstory,
  how,
}: {
  what: ReactNode;
  why: ReactNode;
  backstory: ReactNode;
  how: ReactNode;
}) {
  const items = [
    { tag: "THE 'WHAT'", body: what, color: "cyan" as const, n: "01" },
    { tag: "THE 'WHY'", body: why, color: "violet" as const, n: "02" },
    { tag: "THE 'BACKSTORY'", body: backstory, color: "amber" as const, n: "03" },
    { tag: "THE 'HOW'", body: how, color: "emerald" as const, n: "04" },
  ];
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {items.map((it) => (
        <Reveal key={it.tag}>
          <div className="h-full rounded-xl border border-white/8 bg-white/[0.02] p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="font-mono text-[0.65rem] text-white/25">
                {it.n}
              </span>
              <SectionLabel color={it.color}>{it.tag}</SectionLabel>
            </div>
            <div className="text-sm leading-relaxed text-white/70">
              {it.body}
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export function Stat({
  value,
  label,
  color = "cyan",
}: {
  value: string;
  label: string;
  color?: "cyan" | "violet" | "emerald" | "amber" | "rose";
}) {
  const text = {
    cyan: "text-cyan-300",
    violet: "text-violet-300",
    emerald: "text-emerald-300",
    amber: "text-amber-300",
    rose: "text-rose-300",
  }[color];
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3">
      <div className={`font-mono text-2xl font-semibold ${text}`}>{value}</div>
      <div className="mt-1 text-[0.7rem] uppercase tracking-wider text-white/40">
        {label}
      </div>
    </div>
  );
}
