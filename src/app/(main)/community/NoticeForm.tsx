"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/components/I18nProvider";
import { deleteOfficerNotice, postOfficerNotice } from "./actions";

export default function NoticeForm() {
  const { t } = useI18n();
  const c = t.community;
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (!open)
    return (
      <button type="button" className="btn-ghost mt-3 w-full py-2" onClick={() => setOpen(true)}>
        ✎ {c.newNotice}
      </button>
    );
  return (
    <form
      className="mt-3 space-y-2 rounded-xl bg-paper p-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await postOfficerNotice({ title, body, pinned });
          if ("error" in r && r.error) return setError(r.error);
          setTitle("");
          setBody("");
          setPinned(false);
          setOpen(false);
        });
      }}
    >
      <input className="input" placeholder={c.titlePh} value={title} onChange={(e) => setTitle(e.target.value)} required />
      <textarea className="input min-h-28" placeholder={c.bodyPh} value={body} onChange={(e) => setBody(e.target.value)} />
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
        {c.pin}
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn flex-1" disabled={pending}>
          {pending ? t.auth.wait : c.post}
        </button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
          ✕
        </button>
      </div>
    </form>
  );
}

export function DeleteNotice({ id }: { id: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="shrink-0 text-xs text-muted underline"
      onClick={() => confirm(t.community.confirmRemove) && start(async () => void (await deleteOfficerNotice(id)))}
    >
      {t.community.remove}
    </button>
  );
}
