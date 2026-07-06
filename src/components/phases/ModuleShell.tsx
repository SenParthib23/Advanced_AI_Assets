"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/primitives";

/* Reusable header for deep-dive modules (Phases 2–9). */
export function ModuleHeader({
  phase,
  icon,
  title,
  highlight,
  intro,
  badges = [],
}: {
  phase: number;
  icon: string;
  title: string;
  highlight: string;
  intro: ReactNode;
  badges?: { label: string; color: "cyan" | "violet" | "emerald" | "amber" | "rose" | "slate" }[];
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge color="violet">
          Phase {String(phase).padStart(2, "0")} · Deep Dive
        </Badge>
        {badges.map((b) => (
          <Badge key={b.label} color={b.color}>
            {b.label}
          </Badge>
        ))}
      </div>
      <h1 className="mt-5 flex items-center gap-3 text-balance text-3xl font-bold leading-[1.08] tracking-tight sm:text-4xl">
        <span className="text-3xl">{icon}</span>
        <span>
          {title}
          <span className="mt-1 block text-gradient">{highlight}</span>
        </span>
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/60">
        {intro}
      </p>
    </motion.header>
  );
}
