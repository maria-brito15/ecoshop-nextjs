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
import Icon from "./parts/Icon";
import { getLang, t } from "../i18n";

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
      language: getLang(),
    });
    if (result) {
      setMessages((prev) => [
        ...prev,
        { role: "model", text: result.answer },
      ]);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-[28rem] max-h-[70vh] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-[20px] border-2 border-[#0f3d26] bg-[var(--color-bg-surface)] shadow-[var(--shadow-lg)]"
          >
            <div className="on-deep flex items-center justify-between bg-[#0f3d26] py-1 pl-4 pr-1 text-white">
              <span className="font-bold">{t("Sustainability Chat")}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("Close chat")}
                className="grid h-11 w-11 place-items-center rounded-[14px] hover:bg-white/15"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div ref={listRef} aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
              {messages.length === 0 && (
                <p className="text-[var(--color-text-secondary)]">
                  {t("Ask about a material, how to recycle it or what to use instead.")}
                </p>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] whitespace-pre-wrap rounded-[20px] px-3.5 py-2.5 text-base ${
                    m.role === "user"
                      ? "self-end bg-[var(--color-primary)] text-white"
                      : "self-start bg-[var(--color-bg-surface-hover)]"
                  }`}
                >
                  {t(m.text)}
                </div>
              ))}
              {chat.loading && <p className="text-[var(--color-text-secondary)]">{t("Typing…")}</p>}
              {chat.error && (
                <p role="alert" className="text-[var(--color-error)]">
                  {t(chat.error)}
                </p>
              )}
            </div>

            <form onSubmit={submit} className="flex gap-2 border-t-2 border-dashed border-[var(--color-border-hover)] p-3">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label={t("Your question")}
                placeholder={t("Type your question")}
                maxLength={2000}
                disabled={chat.loading}
                className="field min-w-0 flex-1"
              />
              <button
                type="submit"
                disabled={chat.loading || !text.trim()}
                aria-label={t("Send message")}
                className="btn-primary !px-3.5"
              >
                <Icon name="send" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t("Close chat") : t("Open sustainability chat")}
        className="grid h-14 w-14 place-items-center rounded-full bg-[var(--color-primary)] text-white shadow-[var(--shadow-lg)] hover:bg-[var(--color-primary-hover)]"
      >
        <Icon name={open ? "close" : "chat"} size={24} />
      </button>
    </div>
  );
}
