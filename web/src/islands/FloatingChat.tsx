// Ported from app/components/FloatingChat.tsx (spec 017): React island rendered by Astro.
// app/components/FloatingChat.tsx

/**
 * SUSTAINABILITY CHAT (floating button)
 *
 * REQ-CHAT-06: chat interface for the authenticated user to talk to the
 * sustainability assistant (Gemini, via POST /api/ai/chat).
 *
 * Owner's decision (2026-11-10): a floating button, visible on any page,
 * instead of a dedicated route. The conversation history is not persisted on the
 * server (REQ-CHAT: "edge cases"); it only lives in this component and is lost
 * when the page is reloaded.
 *
 * It only appears for authenticated users (the API requires a session — REQ-CHAT-07).
 */


import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import "./motion/config";
import { useChat } from "@/lib/hooks/useAI";
import { fetchSession } from "@/lib/hooks/session";

type Message = { role: "user" | "model"; text: string };

export default function FloatingChat() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const chat = useChat();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSession().then((user) => setLoggedIn(user !== null));
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, chat.loading]);

  if (!loggedIn) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message || chat.loading) return;

    const history = messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setText("");

    const result = await chat.execute("/api/ai/chat", {
      message,
      history,
    });
    if (result) {
      setMessages((prev) => [
        ...prev,
        { role: "model", text: result.answer },
      ]);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
      {open && (
        <motion.div
          key="chat-panel"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="w-80 sm:w-96 h-[28rem] rounded-2xl flex flex-col overflow-hidden"
          style={{
            background: "var(--color-bg-surface)",
            border: "1px solid var(--color-border)",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{
              background: "var(--color-primary)",
              color: "white",
            }}
          >
            <span className="font-semibold text-sm">
              🌿 Sustainability Chat
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="text-white/80 hover:text-white text-lg leading-none"
            >
              ✕
            </button>
          </div>

          <div
            ref={listRef}
            className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3"
          >
            {messages.length === 0 && (
              <p
                className="text-sm text-center mt-8"
                style={{ color: "var(--color-text-tertiary)" }}
              >
                Ask about recycling, proper disposal or sustainable alternatives.
              </p>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] px-3 py-2 rounded-xl text-sm whitespace-pre-wrap ${
                  m.role === "user" ? "self-end" : "self-start"
                }`}
                style={
                  m.role === "user"
                    ? { background: "var(--color-primary)", color: "white" }
                    : {
                        background: "var(--color-bg-surface-hover)",
                        color: "var(--color-text-primary)",
                      }
                }
              >
                {m.text}
              </div>
            ))}
            {chat.loading && (
              <div
                className="self-start text-sm px-3 py-2"
                style={{ color: "var(--color-text-tertiary)" }}
              >
                Digitando…
              </div>
            )}
            {chat.error && (
              <div className="self-stretch text-xs text-center text-red-600">
                {chat.error}
              </div>
            )}
          </div>

          <form
            onSubmit={submit}
            className="flex items-center gap-2 px-3 py-3"
            style={{ borderTop: "1px solid var(--color-border)" }}
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your question..."
              maxLength={2000}
              disabled={chat.loading}
              className="flex-1 px-3 py-2 rounded-full text-sm border focus:outline-none"
              style={{
                borderColor: "var(--color-border)",
                background: "var(--color-bg-surface-hover)",
                color: "var(--color-text-primary)",
              }}
            />
            <button
              type="submit"
              disabled={chat.loading || !text.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white disabled:opacity-50"
              style={{ background: "var(--color-primary)" }}
            >
              ↑
            </button>
          </form>
        </motion.div>
      )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close chat" : "Open sustainability chat"}
        className="w-14 h-14 rounded-full flex items-center justify-center text-2xl text-white transition-transform hover:scale-105"
        style={{
          background: "var(--color-primary)",
          boxShadow: "0 8px 24px rgba(45,149,105,0.4)",
        }}
      >
        {open ? "✕" : "💬"}
      </button>
    </div>
  );
}
