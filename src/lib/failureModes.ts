/* ============================================================
   The 8 Production Failure Modes for Stateful Multi-Agent
   Workflows in LangGraph — each with symptom, root cause,
   mitigation, severity, and the concept it relates to.
   ============================================================ */

export type Severity = "critical" | "high" | "medium";
export type FailureCategory =
  | "control"
  | "memory"
  | "persistence"
  | "concurrency"
  | "recovery";

export interface FailureMode {
  id: string;
  num: number;
  title: string;
  icon: string;
  severity: Severity;
  category: FailureCategory;
  relatedConcept: string;
  symptom: string;
  rootCause: string;
  mitigation: string;
  codeHint: string;
}

export const FAILURE_MODES: FailureMode[] = [
  {
    id: "unbounded-recursion",
    num: 1,
    title: "Unbounded Recursion / Infinite Agent Loop",
    icon: "∞",
    severity: "critical",
    category: "control",
    relatedConcept: "Cyclic Execution · Recursion Limit",
    symptom:
      "The agent never terminates. It keeps calling tools and reasoning in a cycle, burning tokens and budget until it either hits the recursion limit (default 25) and crashes with a RecursionError, or — if the limit was raised carelessly — runs indefinitely.",
    rootCause:
      "A cyclic graph whose conditional edge has no reliable path to __end__. The routing function keeps returning a node name instead of END because its termination condition is too weak (e.g., it checks for a specific keyword the LLM never emits) or because a tool call loop feeds itself (agent calls tool, tool result triggers another tool call, forever).",
    mitigation:
      "Set a conservative recursion_limit and treat hitting it as a first-class failure (not a crash). Make the termination condition robust: check for the absence of tool_calls in the last message, not a fragile keyword. Add a 'max_iterations' counter channel with a custom take_max reducer, and route to END when it exceeds a threshold. Log and alert on near-limit runs.",
    codeHint:
      'graph.compile(recursion_limit=30)\n# + route(): if state["retry_count"] > 20: return END',
  },
  {
    id: "context-explosion",
    num: 2,
    title: "Context / State Explosion",
    icon: "💥",
    severity: "high",
    category: "memory",
    relatedConcept: "Memory Management · Short-Term Window",
    symptom:
      "After many loop iterations, the messages channel has grown so large that serializing and sending it to the LLM exceeds the model's context window. The call fails with a token-limit error, or worse, silently truncates — the agent 'forgets' the beginning of the conversation and starts giving inconsistent answers.",
    rootCause:
      "The messages channel uses operator.add, so it grows monotonically every superstep. Nothing trims it. In a long-running or multi-agent fan-out graph, dozens of messages accumulate per loop, and the context window fills up. The agent never discards old context because no trimming policy is in place.",
    mitigation:
      "Apply a message-window trimming policy: keep only the last K messages (RemoveMessage middleware or a pre-processor node). For longer histories, summarize older turns into a compact running summary string that replaces them. Also set an InputSchema so only necessary fields enter the prompt. Monitor token utilization per call via tracing.",
    codeHint:
      'from langgraph.graph.message import RemoveMessage\n# trim: return {"messages": [RemoveMessage(id=m.id) for m in old]}',
  },
  {
    id: "serialization-corruption",
    num: 3,
    title: "Checkpoint Serialization Corruption",
    icon: "🗂️",
    severity: "high",
    category: "persistence",
    relatedConcept: "Checkpointing · BaseCheckpointSaver",
    symptom:
      "The checkpointer throws a serialization error when trying to save state after a superstep. Or worse, it saves a corrupted blob that crashes on resume. The thread becomes unrecoverable — every attempt to load it fails, permanently breaking that conversation.",
    rootCause:
      "A node placed a non-serializable object into state — an open file handle, a database connection, an un-picklable class instance, a large binary blob, or an object with no JSON/pickle serializer. The checkpointer (which must serialize state to store it) cannot encode it, and the write either fails or produces a corrupt record.",
    mitigation:
      "Keep state serializable by design: store only primitives, dicts, lists, and message objects (which have built-in serializers). Never put connections, file handles, or custom un-serializable objects in state. Use Pydantic models or TypedDicts with JSON-safe types. Add a pre-checkpoint validation step that rejects non-serializable state before it reaches the saver.",
    codeHint:
      '# state should only hold: str, int, float, list, dict, Message\n# never: conn, file, lock, custom_object_without_serializer',
  },
  {
    id: "replay-breakage",
    num: 4,
    title: "Deterministic-Replay Breakage",
    icon: "🎲",
    severity: "high",
    category: "recovery",
    relatedConcept: "Checkpointing · Time-Travel Replay",
    symptom:
      "You rewind to a past checkpoint and replay forward, but the re-execution produces a DIFFERENT result than the original run. Time-travel debugging shows inconsistent states. HITL resume after an edit yields unexpected divergences. The 'replay reproduces exactly' guarantee is broken.",
    rootCause:
      "One or more nodes are non-deterministic — given the same input state, they return different outputs. The most common culprit is an LLM call with temperature > 0, but it also includes nodes that read a clock, generate a UUID, call a random source, or fetch live external data. Since replay re-runs nodes, non-determinism means the replay diverges from the original.",
    mitigation:
      "For deterministic replay, set temperature=0 (or use a fixed seed) for all LLM calls inside the graph. Cache external data calls so replay reads the original values, not fresh ones. If you need creativity (temperature > 0), persist the LLM's full output in state so replay reads the stored value instead of re-calling the model. Use LangSmith's replay tool which replays cached results.",
    codeHint:
      'llm = ChatOpenAI(temperature=0)  # deterministic\n# or cache model outputs in state for exact replay',
  },
  {
    id: "concurrent-write-race",
    num: 5,
    title: "Concurrent-Write Race Conditions",
    icon: "⚔️",
    severity: "high",
    category: "concurrency",
    relatedConcept: "Reducers · Convergence Algebra",
    symptom:
      "A fan-out graph (conditional edge returning multiple nodes) produces different results on different runs with the same input. Tests pass locally but fail intermittently in CI. The final state is correct sometimes, wrong other times — classic flaky behavior tied to timing.",
    rootCause:
      "Two parallel branches write to the same channel using a non-commutative reducer (typically the default last-writer-wins). The branch that finishes last overwrites the other's value. Since branch completion order depends on network latency, model response time, and tool execution speed, the result is non-deterministic — order-dependent merging.",
    mitigation:
      "Ensure every channel touched by parallel branches uses a commutative + associative reducer. Use operator.add for accumulators, a custom dedup_by_id for sets, or take_max for monotonic counters. Never use the default last-writer-wins on a fan-out-shared channel. Audit your conditional edges: if they return a list, every shared channel must converge.",
    codeHint:
      'documents: Annotated[list, dedup_by_id]  # NOT default\n# dedup is commutative+associative = fan-out safe',
  },
  {
    id: "namespace-collision",
    num: 6,
    title: "Memory Namespace Collisions",
    icon: "🔗",
    severity: "critical",
    category: "memory",
    relatedConcept: "Memory Management · Long-Term Store",
    symptom:
      "User A's agent recalls memories belonging to User B. A multi-tenant deployment leaks data between users. The store.search() returns irrelevant or private results from other tenants. This is not just a bug — it's a data-privacy violation with legal and compliance consequences.",
    rootCause:
      "The long-term Store is queried without a namespace prefix, or with a prefix that's too broad (e.g., searching ('user',) instead of ('user', 'alice')). Because the store is global, an unscoped semantic search matches memories from all namespaces — cross-tenant data bleeds into the results.",
    mitigation:
      "Always scope store queries by a per-user or per-tenant namespace prefix: store.search(namespace_prefix=('user', user_id), query=...). Enforce this at the application layer — never allow an unscoped search. Consider a separate store instance per tenant for hard isolation. Add integration tests that verify no cross-namespace leakage.",
    codeHint:
      'store.search(\n  namespace_prefix=("user", user_id),  # scoped!\n  query="what do they like?",\n)',
  },
  {
    id: "swarm-deadlock",
    num: 7,
    title: "Swarm Handoff Deadlock / Livelock",
    icon: "🌀",
    severity: "medium",
    category: "control",
    relatedConcept: "Orchestration · Swarm Topology",
    symptom:
      "In a swarm topology, two agents repeatedly hand off control to each other without making progress — agent A hands to B, B hands back to A, indefinitely. The run appears alive (tokens are consumed) but produces no useful output, until the recursion limit finally kills it.",
    rootCause:
      "Each agent's handoff trigger overlaps with the other's. Agent A's prompt says 'hand to B for coding tasks,' but agent B's prompt says 'hand to A for unclear requirements.' When a task falls in the overlap, neither takes ownership and they ping-pong. There's no 'final answer' escape hatch in either agent's handoff logic.",
    mitigation:
      "Design handoff boundaries to be mutually exclusive — no task should match two agents' takeover conditions. Give every agent a 'produce a final answer' path that does NOT hand off. Add a global handoff counter with a cap; if an agent receives control more than N times for the same task, force it to answer. Use a supervisor as a fallback arbiter for swarms that deadlock.",
    codeHint:
      '# each agent needs: "if you\'ve tried 3 times, just answer"\n# mutually exclusive handoff conditions prevent ping-pong',
  },
  {
    id: "cold-start-latency",
    num: 8,
    title: "Checkpoint Read Amplification & Cold-Start Latency",
    icon: "🐌",
    severity: "medium",
    category: "persistence",
    relatedConcept: "Checkpointing · Threads",
    symptom:
      "Resuming a long-running thread is slow — sometimes taking seconds before the first token. The checkpointer loads the entire checkpoint history (or a large latest checkpoint) on every resume. Cold starts on old, deep threads stall the UX, and under load the database becomes a bottleneck.",
    rootCause:
      "Every resume calls get(config) which fetches and deserializes the thread's latest checkpoint from the backend. For threads with large state (many messages, big documents), this is a heavy read. If the checkpointer also loads metadata or history unnecessarily, read amplification compounds. High concurrency multiplies the load on the checkpoint store.",
    mitigation:
      "Prune old checkpoints (keep last k) so the store stays lean. Separate large binary blobs (images, PDFs) into object storage and keep only references in state. Use a fast backend (Redis for hot threads, Postgres for durability) with connection pooling. Consider a 'summary checkpoint' that compresses old history. Pre-warm frequently-accessed threads.",
    codeHint:
      '# prune: keep only last k checkpoints\n# offload blobs to S3, keep refs in state\n# use RedisSaver for hot-path low-latency resume',
  },
];

export const CATEGORY_META: Record<
  FailureCategory,
  { label: string; color: "violet" | "cyan" | "amber" | "emerald" | "rose" }
> = {
  control: { label: "Control Flow", color: "violet" },
  memory: { label: "Memory", color: "cyan" },
  persistence: { label: "Persistence", color: "amber" },
  concurrency: { label: "Concurrency", color: "emerald" },
  recovery: { label: "Recovery", color: "rose" },
};

export const SEVERITY_META: Record<
  Severity,
  { label: string; cls: string; dot: string; icon: string }
> = {
  critical: {
    label: "Critical",
    cls: "border-rose-400/40 bg-rose-400/10 text-rose-200",
    dot: "bg-rose-400",
    icon: "🚨",
  },
  high: {
    label: "High",
    cls: "border-amber-400/40 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
    icon: "⚠️",
  },
  medium: {
    label: "Medium",
    cls: "border-cyan-400/40 bg-cyan-400/10 text-cyan-200",
    dot: "bg-cyan-400",
    icon: "⚡",
  },
};
