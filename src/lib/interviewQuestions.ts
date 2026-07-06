/* ============================================================
   The Recruiter Defense Panel — 10 senior-grade interview
   questions on Stateful Multi-Agent Workflows in LangGraph,
   each with a model answer calibrated to 15–18+ LPA depth.
   ============================================================ */

export type Difficulty = "senior" | "staff" | "principal";
export type QTag =
  | "Architecture"
  | "Concurrency"
  | "Persistence"
  | "Memory"
  | "Failure"
  | "Design";

export interface InterviewQuestion {
  id: string;
  num: number;
  question: string;
  difficulty: Difficulty;
  tags: QTag[];
  /** The core "answer in one breath" — the thesis. */
  thesis: string;
  /** The deeper justification, broken into points. */
  points: { heading: string; body: string }[];
  /** The senior differentiator — what separates a good answer from a great one. */
  differentiator: string;
  /** A code snippet or formula that anchors the answer. */
  anchor: string;
}

export const QUESTIONS: InterviewQuestion[] = [
  {
    id: "q1",
    num: 1,
    question:
      "Why does LangGraph permit cycles when traditional workflow engines (Airflow, Prefect) are strictly acyclic? What breaks if you force an agent into a DAG?",
    difficulty: "senior",
    tags: ["Architecture", "Design"],
    thesis:
      "Because an agent's defining property is that it does not know in advance how many steps it needs — it must loop (perceive → reason → act → observe) until the task is genuinely done. A DAG forces you to pre-declare the exact sequence, which defeats autonomy.",
    points: [
      {
        heading: "The DAG assumption",
        body: "Airflow and Prefect model ETL: data flows one direction, a task finishes and hands output to the next. That assumes the plan is known up front. An agent's plan emerges dynamically — it decides at runtime whether to call another tool or produce a final answer.",
      },
      {
        heading: "The conditional edge is the enabler",
        body: "LangGraph's add_conditional_edges lets a function read the current state and return the name of the next node — including one already visited. That single data-driven routing decision is what creates a cycle. Without it, you'd hardcode a fixed number of iterations, which is brittle.",
      },
      {
        heading: "What breaks in a DAG",
        body: "You'd either cap iterations prematurely (the agent gets cut off before finishing), or you'd over-allocate (always running the max). Neither adapts to task complexity. The cycle lets the agent run exactly as long as needed, bounded by the recursion limit as a safety wall.",
      },
    ],
    differentiator:
      "A senior candidate connects this to the ReAct paper (Yao et al., 2022) and explains that the recursion_limit is the formal guarantee that a cyclic graph is still a terminating computation — it's not 'infinite,' it's 'bounded by design.'",
    anchor: "executions ≤ recursion_limit   # the cycle is provably terminating",
  },
  {
    id: "q2",
    num: 2,
    question:
      "Walk me through what happens at a Pregel superstep boundary. Why is the barrier the only place state changes?",
    difficulty: "senior",
    tags: ["Architecture", "Concurrency"],
    thesis:
      "The barrier is the synchronization point where all partial updates from the superstep's nodes are reduced into the shared channel state. Making it the sole mutation point guarantees no node ever sees a half-merged state — which is what makes concurrent fan-out safe and deterministic.",
    points: [
      {
        heading: "The three phases",
        body: "Schedule (compute the frontier of nodes whose turn it is), Execute (each node reads state, returns a partial delta to a private scratchpad), Barrier (all deltas are reduced through their channel reducers into unified state, then checkpointed).",
      },
      {
        heading: "Why not mutate live state",
        body: "If nodes wrote directly to shared state during execution, two parallel branches would race — you'd get torn writes and non-determinism. The barrier collects all deltas first, then reconciles them atomically through the reducers declared in the schema.",
      },
      {
        heading: "The checkpoint payoff",
        body: "Because the barrier produces a clean, fully-reduced state, persisting it is nearly free. That snapshot is the foundation for recovery, time-travel, and HITL resume — they all fall out of the barrier existing.",
      },
    ],
    differentiator:
      "A great candidate notes the BSP (Bulk Synchronous Parallel) lineage from Google's Pregel paper (2010) and explains that the barrier is the agent equivalent of a database transaction's commit point — it's where visibility and durability happen atomically.",
    anchor: "Sₙ = reduce( Sₙ₋₁ , Uₙ )   # applied per-channel at the barrier",
  },
  {
    id: "q3",
    num: 3,
    question:
      "Two parallel branches in a fan-out both write the 'documents' channel. The result is sometimes correct, sometimes wrong. Diagnose and fix.",
    difficulty: "staff",
    tags: ["Concurrency", "Failure"],
    thesis:
      "The 'documents' channel is using the default last-writer-wins reducer, which is neither commutative nor associative. The branch that finishes last overwrites the other, and since finish order depends on latency, the result is non-deterministic. Fix: use a commutative+associative reducer like operator.add or a custom dedup_by_id.",
    points: [
      {
        heading: "The convergence invariant",
        body: "For fan-out safety, the merge must satisfy reduce(reduce(S, Uα), Uβ) == reduce(reduce(S, Uβ), Uα) — the order branches arrive must not matter. Last-writer-wins violates this: f(a,b) ≠ f(b,a) when a≠b.",
      },
      {
        heading: "Why it's intermittent",
        body: "Branch timing varies with network latency, model response time, and tool execution speed. Locally, branch α might always finish first (fast machine); in CI under load, β sometimes wins. Classic flaky test caused by a hidden race.",
      },
      {
        heading: "The fix",
        body: "Annotate the channel with operator.add (list concatenation) or a custom dedup_by_id that unions by document id. Both are commutative and associative, so the merge converges to the same set regardless of arrival order.",
      },
    ],
    differentiator:
      "A staff candidate frames this as a monoid-law violation — the reducer fails associativity/commutativity — and connects it to CRDTs (conflict-free replicated data types) used in collaborative editors, which solve the exact same convergence problem for concurrent edits.",
    anchor: "documents: Annotated[list, dedup_by_id]   # commutative = fan-out safe",
  },
  {
    id: "q4",
    num: 4,
    question:
      "Explain checkpointing and time-travel. If I rewind to checkpoint 4 and inject a different input, why does the replay reproduce deterministically — and when does that guarantee break?",
    difficulty: "staff",
    tags: ["Persistence"],
    thesis:
      "Each superstep is snapshotted, so a thread is a list of durable checkpoints. Rewinding to checkpoint 4 and replaying reproduces exactly because the engine re-applies the same update sequence through deterministic reducers. The guarantee breaks the moment a node is non-deterministic — e.g., an LLM call with temperature > 0.",
    points: [
      {
        heading: "The replay contract",
        body: "Sₙ = replay(ckptₖ, Uₖ₊₁…Uₙ). Loading checkpoint k and re-applying the stored update sequence reproduces state n. This holds because reducers are pure functions of (old, new) and the updates are deterministic.",
      },
      {
        heading: "When it breaks",
        body: "If a node calls the LLM with temperature > 0, re-running it yields a different output. If a node reads a clock or generates a UUID, same problem. The replay diverges from the original because the node's output changed.",
      },
      {
        heading: "The mitigation",
        body: "Use temperature=0 for deterministic nodes, or persist the LLM's full output in state so replay reads the stored value instead of re-calling the model. LangSmith's replay tool replays cached results for exactly this reason.",
      },
    ],
    differentiator:
      "A great candidate distinguishes 'state replay' (re-applying stored updates — always deterministic) from 'node re-execution' (re-running node code — deterministic only if the node is pure), and explains that HITL resume only needs the former, while time-travel debugging often wants the latter.",
    anchor: "Sₙ = replay(ckptₖ, Uₖ₊₁…Uₙ)   # exact iff nodes are deterministic",
  },
  {
    id: "q5",
    num: 5,
    question:
      "What's the difference between short-term and long-term memory in LangGraph? Why must they be separate systems?",
    difficulty: "senior",
    tags: ["Memory", "Design"],
    thesis:
      "Short-term memory is the within-thread messages list held in checkpoint state — fast, free, but ephemeral and bounded by the context window. Long-term memory is the Store — a separate persistence layer that survives across threads and sessions, organized by namespaces and searchable by vector similarity. They're separate because they have different limits, costs, and purposes.",
    points: [
      {
        heading: "Short-term = the scratchpad",
        body: "It's just state['messages']. The agent sees it each turn. It's free (no extra infrastructure), but it's lost when the thread ends and it overflows the context window if it grows unbounded. You manage it with trimming (keep-last-K) or summarization.",
      },
      {
        heading: "Long-term = the Store",
        body: "A BaseStore attached at compile time. You write memories with store.put(namespace, key, value) and recall them later with store.search(namespace_prefix, query) — even from a different thread. It auto-embeds text for semantic (vector) search.",
      },
      {
        heading: "Why separate",
        body: "They solve different problems. The scratchpad is for immediate reasoning context (fast, bounded). The store is for durable recall (persistent, searchable, but costs embeddings + vector storage). Conflating them either wastes context tokens on old data or loses cross-session knowledge.",
      },
    ],
    differentiator:
      "A senior candidate connects this to the Atkinson-Shiffrin multi-store model from cognitive science (1968): working memory (bounded, active) vs long-term memory (vast, associative). LangGraph mirrors the split almost exactly, with semantic search as the AI analog of retrieval-guided recall (RAG).",
    anchor: "store.search(namespace_prefix=('user', uid), query=q)   # scoped recall",
  },
  {
    id: "q6",
    num: 6,
    question:
      "Your multi-tenant agent is leaking user A's memories into user B's results. How did this happen and how do you guarantee isolation?",
    difficulty: "staff",
    tags: ["Memory", "Failure"],
    thesis:
      "The Store is global — an unscoped semantic search matches memories across all namespaces. If you query without a per-user namespace prefix, or with one too broad, user A's facts bleed into user B's results. This is a data-privacy violation, not just a bug. Fix: always scope store.search by a per-tenant namespace prefix, enforced at the application layer.",
    points: [
      {
        heading: "The root cause",
        body: "store.search(query='what do they like?') with no namespace_prefix searches every namespace. Even store.search(('user',)) is too broad — it matches all users. The semantic match finds the most similar memory globally, regardless of who owns it.",
      },
      {
        heading: "The fix",
        body: "Always pass a per-user prefix: store.search(namespace_prefix=('user', user_id), query=...). This restricts the search to that user's namespace subtree. Enforce it in a shared helper so no code path can forget.",
      },
      {
        heading: "Hard isolation",
        body: "For regulated industries, use a separate Store instance per tenant so there's physically no shared table to leak from. Add integration tests that verify zero cross-namespace results. Treat namespace scoping like SQL parameterization — never optional.",
      },
    ],
    differentiator:
      "A staff candidate frames this as the agent equivalent of a SQL injection-class bug — an unscoped query against shared storage — and advocates for defense in depth: namespace prefixing (logical) plus per-tenant store instances (physical) plus automated leakage tests.",
    anchor: 'store.search(namespace_prefix=("user", uid), query=q)  # always scoped',
  },
  {
    id: "q7",
    num: 7,
    question:
      "How do human-in-the-loop interrupts actually work, and why are they only possible because of checkpointing?",
    difficulty: "senior",
    tags: ["Persistence", "Design"],
    thesis:
      "An interrupt freezes the graph at a node boundary, persists the current state as a checkpoint, and yields to the caller. The human can approve, edit, or reject, and the graph resumes from that exact frozen checkpoint. This is only possible because the engine already snapshots every superstep — the interrupt is just a checkpoint with a 'wait here' flag.",
    points: [
      {
        heading: "The mechanism",
        body: "interrupt_before=['review'] tells the engine to stop before that node. When reached, it saves the state and returns 'interrupted' to the caller. Your app calls get_state to inspect, then invoke(None) to approve or update_state + invoke to edit. All paths resume from the checkpoint.",
      },
      {
        heading: "Why checkpointing is the prerequisite",
        body: "Without durable snapshots, freezing mid-run would lose everything on crash. The interrupt reuses the exact same checkpoint machinery from the superstep barrier — it's not new infrastructure, it's a flag on an existing mechanism.",
      },
      {
        heading: "The unbounded wait",
        body: "Because the checkpoint is durable, the human can respond tomorrow. The graph resumes correctly no matter when they act. This makes asynchronous, multi-day approval workflows possible on the same graph.",
      },
    ],
    differentiator:
      "A great candidate explains the interrupt as a coroutine suspension — like 'await' but for a human — where the checkpoint is the frozen continuation. They note that resume(ckpt) == continue() — resuming is identical to never having paused.",
    anchor: "app.update_state(config, edited); app.invoke(None, config)  # edit + resume",
  },
  {
    id: "q8",
    num: 8,
    question:
      "Compare Supervisor, Hierarchical, and Swarm topologies. When would you choose each, and what's the failure blast-radius of each?",
    difficulty: "staff",
    tags: ["Architecture", "Design"],
    thesis:
      "Supervisor centralizes control in a router agent (easy to audit, but hub is a bottleneck and single point of failure). Hierarchical nests subgraphs for scoped isolation (lowest blast-radius — a failed team lead only affects its subtree). Swarm uses peer handoffs (most flexible, lowest latency, but a bad handoff can derail the whole run — highest blast-radius).",
    points: [
      {
        heading: "Supervisor",
        body: "A central router picks the next worker each step. Best for clear control and audit trails. Coupling is high — all traffic through the hub. If the supervisor fails, everything halts. Best for moderate-complexity tasks needing a clear decision trail.",
      },
      {
        heading: "Hierarchical",
        body: "Supervisors-of-supervisors: a root delegates to team leads running their own subgraphs. Scales by divide-and-conquer. Each team is isolated, so a team-lead failure only breaks its subtree. Best for large projects needing team-level composition and isolation.",
      },
      {
        heading: "Swarm",
        body: "No central router — agents hand off control directly via handoff functions. Lowest latency (single hop), maximum flexibility, emergent specialization. But no central brain audits transitions, so a single bad handoff (or deadlock) can derail everything. Best for fluid, conversational flows.",
      },
    ],
    differentiator:
      "A staff candidate maps these to classic distributed-systems patterns (master-worker, recursive decomposition, actor model) and notes that the choice is fundamentally about where you want the decision logic to live: centralized (supervisor), layered (hierarchical), or distributed (swarm).",
    anchor: "supervisor: control=f(router) · swarm: control=g(handoff)",
  },
  {
    id: "q9",
    num: 9,
    question:
      "Your production agent's context explodes after 30 turns and crashes with a token-limit error. Walk through three strategies to fix this, with trade-offs.",
    difficulty: "staff",
    tags: ["Memory", "Failure"],
    thesis:
      "The messages channel grows monotonically (operator.add) with no bound. Three fixes: (1) keep-last-K trimming — simple but loses early context; (2) summarization — compress old turns into a compact summary, preserving gist at the cost of detail; (3) offloading to the long-term Store — move stable facts out of the context entirely, recalled only when relevant.",
    points: [
      {
        heading: "Strategy 1: Window trimming (keep-last-K)",
        body: "Use RemoveMessage middleware or a pre-processor node to evict messages beyond K. Guaranteed to fit the budget. Trade-off: the agent forgets early turns entirely. Best for stateless-ish conversations where only recent context matters.",
      },
      {
        heading: "Strategy 2: Running summarization",
        body: "A background node summarizes the oldest N messages into a compact summary string, replacing them. Preserves the gist of early context in far fewer tokens. Trade-off: summarization can lose specifics, and it adds an LLM call cost.",
      },
      {
        heading: "Strategy 3: Store offloading",
        body: "Extract stable facts (user preferences, decisions) into the long-term Store via namespaces. The context only holds the active conversation; facts are recalled via semantic search only when relevant. Trade-off: adds embedding + storage cost and a retrieval round-trip.",
      },
    ],
    differentiator:
      "A great candidate notes that these compose — you'd typically trim aggressively, summarize the medium-term history, and offload stable facts to the Store — and that you monitor token utilization per call via tracing to tune K before crashes happen, not after.",
    anchor: "|messages′| = min(|messages|, K)   # the trimming guarantee",
  },
  {
    id: "q10",
    num: 10,
    question:
      "Design a stateful multi-agent customer-support system that can loop, pause for manager approval on refunds over $1000, remember the customer across sessions, and never lose a conversation on crash. Map each requirement to a LangGraph feature.",
    difficulty: "principal",
    tags: ["Architecture", "Persistence", "Memory", "Design"],
    thesis:
      "Each requirement maps to a specific LangGraph primitive: cyclic graph + conditional edge (looping), interrupt_before on the refund node + checkpointer (pause/resume), the long-term Store with per-customer namespaces (cross-session memory), and PostgresSaver checkpointing (crash recovery). The system is a single compiled graph with a store and checkpointer attached.",
    points: [
      {
        heading: "Looping (investigate → resolve)",
        body: "Build a cyclic graph: agent reasons, conditionally routes to tools (look up order, check policy), tools return results, control loops back to agent. The conditional edge decides 'route to refund_node' vs 'respond to customer' vs END. Bounded by recursion_limit.",
      },
      {
        heading: "Manager approval on refunds > $1000",
        body: "Set interrupt_before=['refund_node']. When the agent decides to issue a large refund, the graph freezes and checkpoints. A manager reviews via get_state, approves via invoke(None) or edits the amount via update_state. The graph resumes from the frozen checkpoint.",
      },
      {
        heading: "Cross-session memory",
        body: "Attach a BaseStore. After each conversation, extract stable facts (customer tier, recurring issues, preferences) and store.put(namespace=('customer', customer_id, ...)). On new sessions, store.search retrieves them so the agent greets the customer with context.",
      },
      {
        heading: "Crash recovery",
        body: "Compile with PostgresSaver. Every superstep is durably snapshotted. If the process crashes mid-run, the next invoke with the same thread_id loads the latest checkpoint and resumes — no lost work, no re-prompting.",
      },
    ],
    differentiator:
      "A principal candidate discusses the failure modes proactively: the refund channel needs a commutative reducer (no races), the customer_id namespace must be scoped (no leakage), the recursion limit must be set conservatively (no runaway loops), and every LLM node should be temperature=0 or cached (deterministic replay for audits). They treat the design as a single coherent graph, not a patchwork.",
    anchor: "app = graph.compile(checkpointer=PostgresSaver(...), store=store)",
  },
];

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; cls: string; dot: string }
> = {
  senior: {
    label: "Senior",
    cls: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
    dot: "bg-cyan-400",
  },
  staff: {
    label: "Staff",
    cls: "border-violet-400/30 bg-violet-400/10 text-violet-200",
    dot: "bg-violet-400",
  },
  principal: {
    label: "Principal",
    cls: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
};

export const TAG_COLOR: Record<QTag, "cyan" | "violet" | "emerald" | "amber" | "rose" | "slate"> = {
  Architecture: "cyan",
  Concurrency: "emerald",
  Persistence: "amber",
  Memory: "violet",
  Failure: "rose",
  Design: "slate",
};
