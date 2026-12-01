"use client";
// The interactive pieces of the home page (and the "ask about this" buttons the reader shares): the ask box, and
// buttons that open the conversation. Kept free of graph libraries, so every page that uses them stays light.
import { useState } from "react";
import { askStore, useAsk } from "@/lib/client/ask-store";
import { useReady } from "@/lib/client/capture";
import { IconChat, IconSend } from "@/components/ui/Icons";

export function AskOpen({ children, className = "btn btn-outline btn-lg", question }: { children: React.ReactNode; className?: string; question?: string }) {
  return (
    <button className={className} onClick={() => (question ? askStore.ask(question) : askStore.open())}>
      {children}
    </button>
  );
}

export function HomeAsk({ suggestions }: { suggestions: string[] }) {
  const { draft, busy } = useAsk();
  const [q, setQ] = useState("");
  const send = (text: string) => {
    if (!text.trim() || busy) return;
    askStore.ask(text.trim());
    setQ("");
  };
  return (
    <div>
      <form
        className="ask-hero"
        onSubmit={(e) => {
          e.preventDefault();
          send(q || draft);
        }}
      >
        <IconChat size={20} className="ml-2 shrink-0 text-accent" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about an idea, a passage, or something you are facing…" aria-label="Ask the Upanishads" />
        <button className="btn btn-accent btn-lg shrink-0 !rounded-full" disabled={!q.trim() || busy}>
          Ask <IconSend size={16} />
        </button>
      </form>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {suggestions.map((s) => (
          <button key={s} className="chip-q !max-w-[420px] border border-line-2 bg-[var(--surface)]" onClick={() => send(s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Static pages report ready for capture once fonts are in. */
export function HomeReady() {
  useReady(true);
  return null;
}
