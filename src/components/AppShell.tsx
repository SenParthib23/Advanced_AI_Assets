"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "./Sidebar";
import { PHASES } from "@/lib/nav";

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current =
    PHASES.find(
      (p) => (p.href === "/" ? pathname === "/" : pathname.startsWith(p.href)),
    ) ?? PHASES[0];

  return (
    <div className="relative min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-white/8 bg-ink-900/60 backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-ink-900 lg:hidden"
            >
              <Sidebar onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className="lg:pl-72">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/8 bg-ink-950/70 px-4 py-3 backdrop-blur-xl sm:px-8">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg border border-white/10 p-2 text-white/60 transition hover:bg-white/5 lg:hidden"
            aria-label="Open menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 6h16M4 12h16M4 18h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <Link href="/" className="flex items-center gap-2 lg:hidden">
            <span>🕸️</span>
            <span className="text-sm font-semibold">LangGraph Lab</span>
          </Link>

          <div className="ml-auto hidden items-center gap-2 sm:flex">
            <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/30">
              Phase {String(current.number).padStart(2, "0")}
            </span>
            <span className="text-white/15">/</span>
            <span className="text-xs text-white/70">{current.short}</span>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:ml-3">
            <a
              href="https://langchain-ai.github.io/langgraph/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/60 transition hover:bg-white/[0.06] hover:text-white"
            >
              <span>_docs</span>
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                className="opacity-50"
              >
                <path
                  d="M7 17L17 7M17 7H9M17 7v8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </a>
          </div>
        </header>

        <main className="px-4 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
