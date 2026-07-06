import {
  Reveal,
  SectionLabel,
  CodeBlock,
  MathEq,
  FeynmanBlock,
  Badge,
} from "@/components/ui/primitives";
import { ModuleHeader } from "@/components/phases/ModuleShell";
import { TopologySwitcher } from "@/components/widgets/TopologySwitcher";

const SUPERVISOR_CODE = `from langgraph.graph import StateGraph, START, END

# SUPERVISOR: a router agent picks the next worker each step.
graph = StateGraph(AgentState)
graph.add_node("supervisor", supervisor_node)   # the router
graph.add_node("researcher", researcher_node)
graph.add_node("coder", coder_node)

def route(state):
    # supervisor decides who runs next based on the task
    next_agent = state["next"]            # set by supervisor_node
    return next_agent                      # "researcher" | "coder" | END

graph.add_edge(START, "supervisor")
graph.add_conditional_edges("supervisor", route)
# workers ALWAYS return to the supervisor after running
graph.add_edge("researcher", "supervisor")
graph.add_edge("coder", "supervisor")

app = graph.compile(checkpointer=PostgresSaver(...))`;

const SWARM_CODE = `from langgraph.swarm import create_swarm, create_handoff_tool

# SWARM: no central router. Each agent carries a HANDOFF tool
# that transfers control + state directly to the next agent.

handoff_to_coder = create_handoff_tool(agent_name="coder")
handoff_to_reviewer = create_handoff_tool(agent_name="reviewer")

triage = create_react_agent(
    llm, tools=[handoff_to_coder],
    prompt="Route coding tasks to the coder."
)
coder = create_react_agent(
    llm, tools=[code_tool, handoff_to_reviewer],
    prompt="Write code, then hand to reviewer."
)

# create_swarm wires them into a graph where handoffs
# are the edges — agents self-organize by handing off.
app = create_swarm(
    agents=[triage, coder, reviewer],
    default_active_agent="triage",
)`;

const HIERARCHY_CODE = `# HIERARCHICAL: nest subgraphs. A team lead is itself a
# compiled supervisor graph, embedded as a single node.

backend_team = build_supervisor_graph([db_agent, api_agent])
frontend_team = build_supervisor_graph([ui_agent, css_agent])

# The ROOT graph delegates to team leads (which are sub-graphs)
root = StateGraph(RootState)
root.add_node("backend_lead", backend_team)   # ← a whole subgraph
root.add_node("frontend_lead", frontend_team)
root.add_node("root_supervisor", root_supervisor_node)
root.add_edge(START, "root_supervisor")
root.add_conditional_edges("root_supervisor", root_route)`;

export default function OrchestrationPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <ModuleHeader
        phase={8}
        icon="🕸️"
        title="Multi-Agent Orchestration"
        highlight="Topologies"
        intro={
          <>
            How multiple agents are wired together. Three canonical
            architectures — <span className="text-white/85">Supervisor</span>,{" "}
            <span className="text-white/85">Hierarchical</span>, and{" "}
            <span className="text-white/85">Swarm</span> — each trading off
            coupling, latency, and failure blast-radius differently.
          </>
        }
        badges={[
          { label: "Supervisor", color: "violet" },
          { label: "Hierarchical", color: "cyan" },
          { label: "Swarm", color: "emerald" },
        ]}
      />

      {/* ===================== FEYNMAN ===================== */}
      <section className="mt-12">
        <Reveal>
          <SectionLabel index="§8.0" color="violet">
            Wiring Agents Together
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Three ways to make agents cooperate
          </h2>
        </Reveal>
        <div className="mt-6">
          <FeynmanBlock
            what={
              <p>
                <strong className="text-white/90">Multi-agent orchestration</strong>{" "}
                is the architectural decision of <em>how several specialized
                agents are connected</em> to solve a task too complex for one.
                There are three canonical topologies. In a{" "}
                <strong className="text-white/90">Supervisor</strong>{" "}
                architecture, a central router agent receives the task and
                decides, at each step, which single worker agent should act next
                — all control flows through the hub. In a{" "}
                <strong className="text-white/90">Hierarchical</strong>{" "}
                architecture, supervisors are nested: a root supervisor
                delegates whole sub-projects to team leads, who are themselves
                supervisors running their own sub-graphs of workers — supervisors
                of supervisors. In a{" "}
                <strong className="text-white/90">Swarm</strong>, there is no
                central router at all: every agent carries a description of when
                it should take over, and a{" "}
                <strong className="text-white/90">handoff function</strong>{" "}
                transfers control and state directly from one agent to the next
                — peers handing the baton. All three are still just LangGraph
                graphs: nodes, edges, and shared state.
              </p>
            }
            why={
              <p>
                Because no single agent excels at everything. A coding task
                needs research, implementation, and review — different
                specializations, different tools, different prompts. The question
                is <em>who decides the division of labor, and how tightly are
                the agents coupled?</em> The Supervisor gives you a single,
                auditable decision point — easy to debug, but it becomes a
                bottleneck and a single point of failure. Hierarchical scales by{" "}
                <strong className="text-white/90">divide-and-conquer</strong> —
                each team is an isolated subgraph, so complexity is scoped and a
                failed team lead only breaks its subtree, not the whole system.
                Swarm maximizes flexibility and minimizes latency — agents
                transfer control in a single direct hop — but at the cost of
                predictability: there is no central brain auditing every
                transition, so a single bad handoff can send the run off the
                rails. Choosing the topology is choosing which trade-off your
                application can tolerate: <strong className="text-white/90">
                control vs flexibility, latency vs auditability, simplicity vs
                scalability</strong>.
              </p>
            }
            backstory={
              <p>
                These patterns map onto decades of systems-design wisdom. The{" "}
                <strong className="text-white/90">Supervisor</strong> is the
                classic <em>master-worker</em> pattern from distributed computing
                — a master dispatches tasks to workers and aggregates results,
                exactly like MapReduce&apos;s scheduler or a load balancer. The{" "}
                <strong className="text-white/90">Hierarchical</strong> topology
                mirrors <em>organizational hierarchies</em> and{" "}
                <em>recursive decomposition</em> — the same principle behind
                divide-and-conquer algorithms and microservice team structures
                (Conway&apos;s Law: systems mirror org charts). The{" "}
                <strong className="text-white/90">Swarm</strong> is the{" "}
                <em>actor model</em> — autonomous actors passing messages
                directly, like Erlang processes or Akka actors — and also echoes{" "}
                <em>subsumption architecture</em> from robotics (Brooks, 1986),
                where simple agents hand off control without a central planner.
                LangGraph&apos;s official libraries,{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  langgraph-supervisor
                </code>{" "}
                and{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                  langgraph-swarm
                </code>
                , encode these patterns as reusable builders so you don&apos;t
                wire the edges by hand.
              </p>
            }
            how={
              <div className="space-y-3">
                <p>
                  In code, all three are graphs — the difference is the{" "}
                  <em>edge structure</em>. <strong>Supervisor:</strong> workers
                  always edge back to the supervisor, which uses a conditional
                  edge to pick the next worker. <strong>Hierarchical:</strong>{" "}
                  compile a sub-graph (itself a supervisor) and add it as a{" "}
                  <em>single node</em> in the parent graph — composition by
                  nesting. <strong>Swarm:</strong> each agent is given a{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.72rem]">
                    create_handoff_tool
                  </code>
                  ; when an agent invokes it, control transfers directly to the
                  target agent, carrying state along. The handoff is the edge,
                  decided at runtime by the agent itself.
                </p>
                <CodeBlock code={SUPERVISOR_CODE} caption="Supervisor: conditional edge picks the next worker; workers always return to the hub." />
                <MathEq
                  expr="supervisor: control = f(router),   swarm: control = g(handoff)"
                  label="CONTROL FLOW MODEL"
                  color="violet"
                  plain="In a supervisor, control is decided by a central router function. In a swarm, control is decided by agents handing off to each other. The supervisor is centralized routing; the swarm is decentralized, emergent routing."
                />
              </div>
            }
          />
        </div>
      </section>

      {/* ===================== WIDGET: TOPOLOGY SWITCHER ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§8.1" color="cyan">
            Interactive · The Topology Switcher
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Compare all three architectures live
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
            Toggle between{" "}
            <span className="text-violet-300">Supervisor</span>,{" "}
            <span className="text-cyan-300">Hierarchical</span>, and{" "}
            <span className="text-emerald-300">Swarm</span>. Watch how the edge
            structure and control flow change — and how the trade-off panel
            (coupling, latency, blast-radius) shifts with each. The particles
            trace the actual delegation paths.
          </p>
        </Reveal>
        <div className="mt-6">
          <TopologySwitcher />
        </div>
      </section>

      {/* ===================== SWARM + HIERARCHY CODE ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§8.2" color="emerald">
            Swarm &amp; Hierarchical in Code
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Handoffs and nested subgraphs
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div>
            <Reveal>
              <div className="mb-2 flex items-center gap-2">
                <Badge color="emerald">Swarm</Badge>
                <span className="font-mono text-[0.66rem] text-white/40">
                  create_handoff_tool
                </span>
              </div>
              <CodeBlock code={SWARM_CODE} caption="Handoffs ARE the edges. Agents self-organize." />
            </Reveal>
          </div>
          <div>
            <Reveal delay={0.05}>
              <div className="mb-2 flex items-center gap-2">
                <Badge color="cyan">Hierarchical</Badge>
                <span className="font-mono text-[0.66rem] text-white/40">
                  subgraph as node
                </span>
              </div>
              <CodeBlock code={HIERARCHY_CODE} caption="A compiled team-lead graph becomes a single node in the parent." />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===================== COMPARISON TABLE ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§8.3" color="violet">
            The Decision Matrix
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            Which topology when?
          </h2>
        </Reveal>
        <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
          <div className="grid grid-cols-4 border-b border-white/8 bg-white/[0.03] px-4 py-2.5 font-mono text-[0.58rem] uppercase tracking-widest text-white/40">
            <span>Topology</span>
            <span className="text-violet-300">Control</span>
            <span className="text-cyan-300">Scaling</span>
            <span className="text-emerald-300">Best For</span>
          </div>
          {[
            ["Supervisor", "central router", "limited by hub", "clear control & audit trail"],
            ["Hierarchical", "nested supervisors", "scales by teams", "large projects, isolation"],
            ["Swarm", "peer handoffs", "highly scalable", "fluid, conversational flows"],
          ].map((row, i) => (
            <div
              key={i}
              className={`grid grid-cols-4 gap-2 px-4 py-3 text-[0.78rem] ${
                i % 2 === 0 ? "bg-white/[0.01]" : ""
              }`}
            >
              <span className="font-mono text-white/80">{row[0]}</span>
              <span className="text-white/65">{row[1]}</span>
              <span className="text-white/65">{row[2]}</span>
              <span className="text-white/65">{row[3]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ===================== KEY TAKEAWAYS ===================== */}
      <section className="mt-16">
        <Reveal>
          <SectionLabel index="§8.4" color="amber">
            Lock It In
          </SectionLabel>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            The topology mental model
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[
            { n: "01", t: "All three are just graphs", d: "Supervisor, hierarchical, and swarm differ only in edge structure. Nodes are agents; edges define who can talk to whom." },
            { n: "02", t: "Supervisor = centralized", d: "A router decides every transition. Easy to debug and audit, but the hub is a bottleneck and single point of failure." },
            { n: "03", t: "Hierarchical = scoped isolation", d: "Nest subgraphs so each team's complexity is contained. A team-lead failure only affects its subtree — lowest blast-radius." },
            { n: "04", t: "Swarm = emergent", d: "Handoff functions let agents transfer control directly. Maximum flexibility and lowest latency, but hardest to predict and debug." },
          ].map((k, i) => (
            <Reveal key={k.n} delay={i * 0.04}>
              <div className="flex h-full gap-4 rounded-xl border border-white/8 bg-white/[0.02] p-5">
                <span className="font-mono text-lg text-white/25">{k.n}</span>
                <div>
                  <h3 className="text-sm font-semibold text-white">{k.t}</h3>
                  <p className="mt-1.5 text-[0.82rem] leading-relaxed text-white/55">{k.d}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===================== FOOTER CTA ===================== */}
      <Reveal>
        <div className="mt-16 overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.06] to-emerald-400/[0.06] p-7 text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-violet-300">
            ✅ Phase 08 of 12 — Deep Dive Complete
          </p>
          <h3 className="mt-3 text-xl font-semibold">
            Agents cooperate. Now watch them stream in real time.
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/55">
            Phase 09 reveals{" "}
            <span className="text-white/80">streaming &amp; observability</span>{" "}
            — token-by-token streaming, state-diff events, and tracing for
            debugging multi-agent runs.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
