"use client";
import Fi from "@/components/Fi";

import Reactions from "@/components/Reactions";

import EmojiButton from "@/components/EmojiButton";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { addComment, deleteComment, type Comment } from "@/app/(main)/calendar/comment-actions";
import { LOCALE } from "@/lib/i18n";

/** 일정 아래 댓글 (생일 축하, 행사 이야기) */
export default function Comments({ target, items, me, isAdmin = false }: { target: string; items: Comment[]; me: string; isAdmin?: boolean }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(items.length > 0);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  const post = () =>
    start(async () => {
      setErr("");
      const r = await addComment(target, text);
      if (r.error) return setErr(r.error);
      setText("");
      router.refresh();
    });
  const remove = (id: string) =>
    confirm(t.comments.confirmDelete) &&
    start(async () => {
      const r = await deleteComment(id);
      if (r.error) setErr(r.error);
      router.refresh();
    });

  const when = (s: string) =>
    new Date(s).toLocaleString(LOCALE[lang], { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 text-sm text-accent">
        <Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />{t.comments.write}
      </button>
    );

  return (
    <div className="mt-3 space-y-2 border-t border-line pt-3">
      {items.map((c) => (
        <div key={c.id} className="text-sm">
          <p className="flex items-baseline gap-2">
            <span className="font-semibold">{c.name}</span>
            <span className="text-xs text-muted">{when(c.created_at)}</span>
            {(c.user_id === me || isAdmin) && (
              <button type="button" onClick={() => remove(c.id)} className="ml-auto text-xs text-muted hover:text-red-600" disabled={pending}>
                {t.comments.remove}
              </button>
            )}
          </p>
          <Reactions target={`comment|${c.id}`}>
            <p className="whitespace-pre-line break-words leading-6">{c.body}</p>
          </Reactions>
        </div>
      ))}
      <form
        className="flex items-end gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) post();
        }}
      >
        <EmojiButton onPick={(e) => setText((x) => x + e)} />
        <textarea
          className="input min-h-10 flex-1 resize-none py-2 text-sm"
          rows={1}
          maxLength={1000}
          placeholder={t.comments.placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn shrink-0 py-2" disabled={pending || !text.trim()}>
          {t.comments.post}
        </button>
      </form>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}
