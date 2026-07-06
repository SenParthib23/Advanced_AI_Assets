export type PhaseStatus = "built" | "locked";

export interface PhaseNav {
  number: number;
  slug: string;
  href: string;
  title: string;
  short: string;
  icon: string;
  category: "Foundation" | "Deep Dive" | "Sandbox" | "Production";
  status: PhaseStatus;
  tagline: string;
}

/**
 * The 12-Phase master navigation. As each phase is built, its `status`
 * flips from "locked" → "built" and the route becomes live.
 */
export const PHASES: PhaseNav[] = [
  {
    number: 1,
    slug: "primer",
    href: "/",
    title: "The Primer & System Skeleton",
    short: "Primer",
    icon: "🧭",
    category: "Foundation",
    status: "built",
    tagline: "High-level architecture, routing & the interactive system graph.",
  },
  {
    number: 2,
    slug: "state-graph",
    href: "/modules/state-graph",
    title: "StateGraph & The Channel Abstraction",
    short: "StateGraph",
    icon: "🧩",
    category: "Deep Dive",
    status: "built",
    tagline: "Typed state, channels, and per-field merge rules.",
  },
  {
    number: 3,
    slug: "cyclic-execution",
    href: "/modules/cyclic-execution",
    title: "Cyclic Execution & The Pregel Superstep Model",
    short: "Cyclic Exec",
    icon: "🔄",
    category: "Deep Dive",
    status: "built",
    tagline: "Supersteps, the scheduler frontier, and conditional edges.",
  },
  {
    number: 4,
    slug: "reducers",
    href: "/modules/reducers",
    title: "Reducers, Convergence & State Algebra",
    short: "Reducers",
    icon: "➕",
    category: "Deep Dive",
    status: "built",
    tagline: "The merge functions that keep multi-agent state deterministic.",
  },
  {
    number: 5,
    slug: "checkpointing",
    href: "/modules/checkpointing",
    title: "Checkpointing & State Recovery / Time-Travel",
    short: "Checkpoints",
    icon: "⏪",
    category: "Deep Dive",
    status: "built",
    tagline: "Durable snapshots, threads, rewind & deterministic replay.",
  },
  {
    number: 6,
    slug: "human-in-the-loop",
    href: "/modules/human-in-the-loop",
    title: "Human-in-the-Loop Interrupts & Pause/Resume",
    short: "HITL",
    icon: "🤚",
    category: "Deep Dive",
    status: "built",
    tagline: "interrupt_before, interrupt_after, and resume from a checkpoint.",
  },
  {
    number: 7,
    slug: "memory",
    href: "/modules/memory",
    title: "Memory Management: Short vs Long-Term",
    short: "Memory",
    icon: "🧠",
    category: "Deep Dive",
    status: "built",
    tagline: "Within-thread scratchpad vs the cross-session Store.",
  },
  {
    number: 8,
    slug: "orchestration",
    href: "/modules/orchestration",
    title: "Multi-Agent Orchestration Topologies",
    short: "Topology",
    icon: "🕸️",
    category: "Deep Dive",
    status: "built",
    tagline: "Supervisor, hierarchical, and swarm handoffs.",
  },
  {
    number: 9,
    slug: "streaming",
    href: "/modules/streaming",
    title: "Streaming & Observability",
    short: "Streaming",
    icon: "📡",
    category: "Deep Dive",
    status: "built",
    tagline: "Token streaming, state-diff events, and tracing.",
  },
  {
    number: 10,
    slug: "sandbox",
    href: "/sandbox",
    title: "Cognitive Sandbox — The Multi-Variable Playground",
    short: "Sandbox",
    icon: "🎛️",
    category: "Sandbox",
    status: "built",
    tagline: "Tune recursion, memory window & token budget live.",
  },
  {
    number: 11,
    slug: "failure-modes",
    href: "/failure-modes",
    title: "Production Failure Modes & Mitigation",
    short: "Failure Modes",
    icon: "🛡️",
    category: "Production",
    status: "built",
    tagline: "8 failure modes mapped to architectural fixes.",
  },
  {
    number: 12,
    slug: "interview",
    href: "/interview",
    title: "The Recruiter Defense Panel",
    short: "Interview",
    icon: "🎤",
    category: "Production",
    status: "built",
    tagline: "8+ senior-grade interview questions with model answers.",
  },
];

export const CATEGORIES: { name: PhaseNav["category"]; color: string }[] = [
  { name: "Foundation", color: "cyan" },
  { name: "Deep Dive", color: "violet" },
  { name: "Sandbox", color: "emerald" },
  { name: "Production", color: "amber" },
];
