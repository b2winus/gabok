"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { shareMembers, type ShareMember } from "./actions";

/** 새 메시지: 회원을 골라 대화로 */
export default function NewMessage() {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [people, setPeople] = useState<ShareMember[] | null>(null);
  const [q, setQ] = useState("");
  const show = () => {
    setOpen(true);
    if (!people) shareMembers().then((p) => setPeople(p ?? []));
  };
  const list = (people ?? []).filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <button type="button" onClick={show} className="btn px-3 py-1.5">
        ✏️ {t.inbox.newMsg}
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setOpen(false)}>
            <div className="gabok-sheet flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-3xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
              <p className="mb-2 font-semibold">{t.inbox.newMsg}</p>
              <input autoFocus className="input" placeholder={t.inbox.search} value={q} onChange={(e) => setQ(e.target.value)} />
              <ul className="mt-2 min-h-0 flex-1 divide-y divide-line overflow-y-auto">
                {people === null && <li className="py-3 text-sm text-muted">…</li>}
                {people !== null && list.length === 0 && <li className="py-3 text-sm text-muted">{t.inbox.noOne}</li>}
                {list.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-paper" onClick={() => router.push(`/inbox/${p.id}`)}>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">{p.name.slice(0, 1)}</span>
                      {p.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
