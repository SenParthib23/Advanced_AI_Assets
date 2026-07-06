import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "LangGraph Deep Dive Lab — Stateful Multi-Agent Workflows",
  description:
    "An immersive, interactive course on cyclic execution graphs, state recovery, and memory management in LangGraph. Senior engineering depth.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ink-950 text-white antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
