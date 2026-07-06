"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PHASES, CATEGORIES, type PhaseNav } from "@/lib/nav";

const catColor: Record<string, string> = {
  Foundation: "text-cyan-300",
  "Deep Dive": "text-violet-300",
  Sandbox: "text-emerald-300",
  Production: "text-amber-300",
};

function PhaseRow({
  phase,
  active,
}: {
  phase: PhaseNav;
  active: boolean;
}) {
  const inner = (
    <>
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm ${
          active
            ? "bg-cyan-400/20 ring-1 ring-cyan-400/40"
            : phase.status === "built"
              ? "bg-white/5"
              : "bg-white/[0.02]"
        }`}
      >
        {phase.status === "locked" ? (
          <LockIcon />
        ) : (
          <span>{phase.icon}</span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span
            className={`font-mono text-[0.6rem] ${
              phase.status === "locked" ? "text-white/20" : "text-white/30"
            }`}
          >
            P{String(phase.number).padStart(2, "0")}
          </span>
          <span
            className={`truncate text-[0.8rem] ${
              phase.status === "locked" ? "text-white/35" : "text-white/80"
            }`}
          >
            {phase.short}
          </span>
        </span>
      </span>
      {active && (
        <motion.span
          layoutId="active-pill"
          className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-cyan-400"
        />
      )}
    </>
  );

  const baseCls = `group relative flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${
    active
      ? "bg-white/[0.06]"
      : phase.status === "built"
        ? "hover:bg-white/[0.04]"
        : "cursor-not-allowed"
  }`;

  if (phase.status === "built") {
    return (
      <Link href={phase.href} className={baseCls}>
        {inner}
      </Link>
    );
  }
  return (
    <div className={baseCls} title={`Unlocks in Phase ${phase.number}`}>
      {inner}
    </div>
  );
}

function LockIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      className="text-white/30"
    >
      <path
        d="M6 10V8a6 6 0 1112 0v2M5 10h14v10H5z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center gap-3 px-5 pt-6 pb-5"
      >
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/30 to-violet-500/30 ring-1 ring-white/10">
          <span className="text-lg">🕸️</span>
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-ink-950" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">LangGraph</div>
          <div className="font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
            Deep Dive Lab
          </div>
        </div>
      </Link>

      {/* Progress */}
      <div className="px-5 pb-4">
        {(() => {
          const built = PHASES.filter((p) => p.status === "built").length;
          const pct = (built / PHASES.length) * 100;
          return (
            <>
              <div className="flex items-center justify-between font-mono text-[0.62rem] text-white/35">
                <span>BUILD PROGRESS</span>
                <span className="text-cyan-300">
                  {built} / {PHASES.length}
                </span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/8">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
                />
              </div>
            </>
          );
        })()}
      </div>

      {/* Nav grouped by category */}
      <nav className="flex-1 overflow-y-auto px-3 pb-6">
        {CATEGORIES.map((cat) => {
          const phases = PHASES.filter((p) => p.category === cat.name);
          if (!phases.length) return null;
          return (
            <div key={cat.name} className="mb-5">
              <div className="px-2.5 pb-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-white/25">
                <span className={catColor[cat.name]}>▸ </span>
                {cat.name}
              </div>
              <div className="space-y-0.5">
                {phases.map((p) => (
                  <PhaseRow
                    key={p.slug}
                    phase={p}
                    active={
                      p.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(p.href)
                    }
                  />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/8 px-5 py-3">
        <p className="font-mono text-[0.58rem] leading-relaxed text-white/25">
          Senior Engineering Depth · 15–18+ LPA benchmark
        </p>
      </div>
    </div>
  );
}
