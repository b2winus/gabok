"use client";

import EmojiButton from "@/components/EmojiButton";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { sendMessage } from "../actions";

const MAX = 1000;

/** 대화 아래 메시지 입력칸 (Enter 보내기, Shift+Enter 줄바꿈) */
export default function Composer({ to }: { to: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const box = useRef<HTMLTextAreaElement>(null);
  const send = () => {
    const body = text.trim();
    if (!body || pending) return;
    start(async () => {
      const res = await sendMessage(to, body);
      if (res.error) setErr(res.error);
      else {
        setText("");
        setErr("");
        router.refresh();
        setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 300);
        box.current?.focus();
      }
    });
  };
  return (
    <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 md:bottom-4">
      {err && <p className="mb-1 text-sm text-red-600">{t.inbox.sendFail}: {err}</p>}
      <div className="flex items-end gap-2 rounded-2xl border border-line bg-white p-2 shadow-sm">
        <EmojiButton onPick={(e) => setText((x) => (x + e).slice(0, MAX))} />
        <textarea
          ref={box}
          rows={1}
          maxLength={MAX}
          value={text}
          placeholder={t.inbox.placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              send();
            }
          }}
          className="max-h-40 min-h-[2.5rem] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none [field-sizing:content]"
        />
        <button type="button" onClick={send} disabled={!text.trim() || pending} className="btn shrink-0 px-4 py-2">
          {t.inbox.send}
        </button>
      </div>
      {text.length > MAX - 100 && <p className="mt-1 text-right text-xs text-muted">{text.length}/{MAX}</p>}
    </div>
  );
}
