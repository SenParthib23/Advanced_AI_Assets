"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   Streaming Visualizer (Phase 9 centerpiece)
   Simulates the two streaming modes of LangGraph:
   1. TOKEN streaming — LLM output appears word-by-word
   2. STATE-DIFF / event streaming — you see each superstep's
      node updates as discrete events
   Uses setInterval to fake a real-time stream.
   ============================================================ */

type Mode = "tokens" | "events";

// Scripted token stream (the agent's reply, word by word)
const TOKEN_STREAM = [
  "Based", "on", "the", "search", "results,", "the", "best", "laptop",
  "for", "developers", "is", "the", "Framework", "16.", "It", "offers",
  "a", "modular", "16-inch", "display,", "an", "AMD", "Ryzen", "processor,",
  "and", "expandable", "ports.", "Would", "you", "like", "a", "comparison?",
];

// Scripted event stream (node completions + state diffs)
interface StreamEvent {
  event: string;
  node: string;
  diff: string;
  delay: number;
}

const EVENT_STREAM: StreamEvent[] = [
  { event: "on_chain_start", node: "agent", diff: "", delay: 200 },
  { event: "on_chat_model_stream", node: "agent", diff: "+ token: 'Based'", delay: 150 },
  { event: "on_chat_model_stream", node: "agent", diff: "+ token: 'on'", delay: 120 },
  { event: "on_chat_model_stream", node: "agent", diff: "+ token: 'the'", delay: 110 },
  { event: "tool_call", node: "agent", diff: "→ tool_call: web_search", delay: 400 },
  { event: "on_chain_start", node: "tools", diff: "", delay: 200 },
  { event: "on_tool_end", node: "tools", diff: "+ messages: [search_result]", delay: 300 },
  { event: "on_chain_start", node: "agent", diff: "", delay: 350 },
  { event: "on_chat_model_stream", node: "agent", diff: "+ token: 'Framework'", delay: 180 },
  { event: "on_chat_model_stream", node: "agent", diff: "+ token: '16'", delay: 120 },
  { event: "on_chain_end", node: "agent", diff: "✓ final answer ready", delay: 400 },
  { event: "on_chain_end", node: "__end__", diff: "✓ graph complete", delay: 200 },
];

export function StreamingVisualizer() {
  const [mode, setMode] = useState<Mode>("tokens");
  const [playing, setPlaying] = useState(false);
  const [tokens, setTokens] = useState<string[]>([]);
  const [events, setEvents] = useState<StreamEvent[]>([]);
  const [cursor, setCursor] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Reset helper
  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPlaying(false);
    setTokens([]);
    setEvents([]);
    setCursor(0);
  }, []);

  // cleanup on unmount
  useEffect(() => {
    return () => timers.current.forEach(clearTimeout);
  }, []);

  // token streaming loop
  useEffect(() => {
    if (!playing || mode !== "tokens") return;
    if (cursor >= TOKEN_STREAM.length) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => {
      setTokens((p) => [...p, TOKEN_STREAM[cursor]]);
      setCursor((c) => c + 1);
    }, 120 + Math.random() * 130);
    timers.current.push(t);
    return () => clearTimeout(t);
  }, [playing, mode, cursor]);

  // event streaming loop
  useEffect(() => {
    if (!playing || mode !== "events") return;
    if (cursor >= EVENT_STREAM.length) {
      setPlaying(false);
      return;
    }
    const ev = EVENT_STREAM[cursor];
    const t = setTimeout(() => {
      setEvents((p) => [...p, ev]);
      setCursor((c) => c + 1);
    }, ev.delay);
    timers.current.push(t);
    return () => clearTimeout(t);
  }, [playing, mode, cursor]);

  function play() {
    if (cursor >= (mode === "tokens" ? TOKEN_STREAM.length : EVENT_STREAM.length)) {
      reset();
    }
    setPlaying(true);
  }

  const totalItems = mode === "tokens" ? TOKEN_STREAM.length : EVENT_STREAM.length;
  const progress = Math.min(100, (cursor / totalItems) * 100);

  return (
    <div className="space-y-5">
      {/* Mode toggle */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-white/10 bg-white/[0.02] p-1">
          <button
            onClick={() => {
              setMode("tokens");
              reset();
            }}
            className={`rounded-lg px-4 py-2 font-mono text-[0.72rem] transition ${
              mode === "tokens" ? "bg-cyan-400/15 text-cyan-200" : "text-white/45 hover:text-white/70"
            }`}
          >
            🪙 token stream
          </button>
          <button
            onClick={() => {
              setMode("events");
              reset();
            }}
            className={`rounded-lg px-4 py-2 font-mono text-[0.72rem] transition ${
              mode === "events" ? "bg-violet-400/15 text-violet-200" : "text-white/45 hover:text-white/70"
            }`}
          >
            ⚡ state-diff events
          </button>
        </div>
      </div>

      {/* Playback controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={playing ? reset : play}
          className={`flex items-center gap-2 rounded-lg border px-5 py-2.5 font-mono text-xs transition ${
            playing
              ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
              : "border-cyan-400/30 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20"
          }`}
        >
          {playing ? "⏹ stop" : "▶ stream"}
        </button>
        {!playing && cursor === totalItems && (
          <span className="font-mono text-[0.66rem] text-emerald-300">✓ stream complete</span>
        )}
        <div className="ml-auto h-1.5 w-32 overflow-hidden rounded-full bg-white/8">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.2 }}
          />
        </div>
        <span className="font-mono text-[0.6rem] text-white/35">
          {cursor}/{totalItems}
        </span>
      </div>

      {/* Stream output */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/60">
        <div className="flex items-center justify-between border-b border-white/8 bg-white/[0.03] px-4 py-2.5">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/40">
            {mode === "tokens" ? "astream_events · tokens" : "astream_events · updates"}
          </span>
          {playing && (
            <span className="flex items-center gap-1.5 font-mono text-[0.6rem] text-cyan-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
              streaming
            </span>
          )}
        </div>

        <AnimatePresence mode="wait">
          {mode === "tokens" ? (
            <motion.div
              key="tokens"
              className="min-h-[260px] p-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="rounded-xl border border-violet-400/20 bg-violet-400/[0.03] p-4">
                <div className="mb-2 font-mono text-[0.58rem] uppercase tracking-widest text-violet-300/60">
                  agent reply · streaming
                </div>
                <p className="text-[0.92rem] leading-relaxed text-white/85">
                  {tokens.length === 0 && !playing && (
                    <span className="text-white/30">Press ▶ stream to begin…</span>
                  )}
                  {tokens.map((tok, i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.15 }}
                      className="mr-1 inline-block"
                    >
                      {tok}
                    </motion.span>
                  ))}
                  {playing && (
                    <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-cyan-400 align-middle" />
                  )}
                </p>
              </div>

              {/* latency stat */}
              <div className="mt-4 flex items-center gap-4">
                <div>
                  <span className="font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
                    first token
                  </span>
                  <div className="font-mono text-sm text-cyan-300">
                    {tokens.length > 0 ? "~120ms" : "—"}
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[0.58rem] uppercase tracking-widest text-white/30">
                    tokens/sec
                  </span>
                  <div className="font-mono text-sm text-emerald-300">
                    {playing ? "~5.2" : "—"}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="events"
              className="min-h-[260px] space-y-1.5 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {events.length === 0 && !playing && (
                <p className="px-2 py-8 text-center font-mono text-[0.7rem] text-white/30">
                  Press ▶ stream to see state-diff events…
                </p>
              )}
              {events.map((ev, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-3 rounded-lg border border-white/8 bg-white/[0.015] px-3 py-2"
                >
                  <span
                    className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[0.56rem] ${
                      ev.event.includes("start")
                        ? "bg-cyan-400/15 text-cyan-200"
                        : ev.event.includes("end")
                          ? "bg-emerald-400/15 text-emerald-200"
                          : ev.event.includes("tool")
                            ? "bg-amber-400/15 text-amber-200"
                            : "bg-violet-400/15 text-violet-200"
                    }`}
                  >
                    {ev.event}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[0.66rem] text-white/70">
                      node: {ev.node}
                    </span>
                    {ev.diff && (
                      <span className="mt-0.5 block font-mono text-[0.62rem] text-emerald-300/70">
                        {ev.diff}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
