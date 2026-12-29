"use client";
import Fi from "@/components/Fi";

import RichText from "@/components/Embeds";
import { useState, useTransition } from "react";
import { useI18n } from "@/components/I18nProvider";
import { formatDate } from "@/lib/format";
import type { FamilyPost, FamilyPostKind } from "@/lib/types";
import { deleteFamilyPost, saveFamilyPost, type FamilyPostInput } from "./actions";

export type PostView = FamilyPost & { author: string };

const blank = (kind: FamilyPostKind): FamilyPostInput => ({ kind, title: "", body: "", passage: "", meet_date: "", place: "" });

function PostForm({
  familyId,
  initial,
  id,
  onDone,
}: {
  familyId: string;
  initial: FamilyPostInput;
  id?: string;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const c = t.community;
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = (patch: Partial<FamilyPostInput>) => setV((p) => ({ ...p, ...patch }));
  return (
    <form
      className="mt-3 space-y-2 rounded-xl bg-paper p-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveFamilyPost(familyId, v, id);
          if ("error" in r && r.error) return setError(r.error);
          onDone();
        });
      }}
    >
      {v.kind === "meeting" && (
        <div className="grid grid-cols-[9.5rem_1fr] gap-1.5">
          <input type="date" className="input" value={v.meet_date} onChange={(e) => set({ meet_date: e.target.value })} />
          <input className="input" placeholder={c.placePh} value={v.place} onChange={(e) => set({ place: e.target.value })} />
        </div>
      )}
      <input className="input" placeholder={c.titlePh} value={v.title} onChange={(e) => set({ title: e.target.value })} />
      <textarea className="input min-h-28" placeholder={c.bodyPh} value={v.body} onChange={(e) => set({ body: e.target.value })} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn flex-1" disabled={pending}>
          {pending ? t.auth.wait : id ? c.save : c.post}
        </button>
        <button type="button" className="btn-ghost" onClick={onDone}>
          {c.cancel}
        </button>
      </div>
    </form>
  );
}

function Post({ p, familyId, canEdit, canDelete }: { p: PostView; familyId: string; canEdit: boolean; canDelete: boolean }) {
  const { t, lang } = useI18n();
  const c = t.community;
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  if (editing)
    return (
      <li className="py-2">
        <PostForm
          familyId={familyId}
          id={p.id}
          initial={{ kind: p.kind, title: p.title, body: p.body, passage: p.passage, meet_date: p.meet_date ?? "", place: p.place }}
          onDone={() => setEditing(false)}
        />
      </li>
    );
  return (
    <li className="py-3">
      {p.kind === "meeting" && (p.meet_date || p.place) && (
        <p className="mb-1 text-sm font-semibold text-accent">
          {[p.meet_date && formatDate(p.meet_date, lang), p.place && `📍 ${p.place}`].filter(Boolean).join(" · ")}
        </p>
      )}
      {p.title && <h3 className="font-semibold">{p.title}</h3>}
      {p.body && <div className="mt-1 whitespace-pre-line break-words text-[15px] leading-7 text-ink/85"><RichText text={p.body} /></div>}
      <div className="mt-1 flex items-center gap-3 text-xs text-muted">
        <span className="min-w-0 flex-1 truncate">
          {p.author} · {formatDate(p.created_at.slice(0, 10), lang, false)}
        </span>
        {canEdit && (
          <button type="button" className="underline" onClick={() => setEditing(true)}>
            {c.edit}
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            disabled={pending}
            className="underline"
            onClick={() => confirm(c.confirmDelete) && start(async () => void (await deleteFamilyPost(p.id)))}
          >
            {c.remove}
          </button>
        )}
      </div>
    </li>
  );
}

/** 가족모임 / 말씀 묵상 / 기도제목 한 묶음 */
export default function FamilyPosts({
  familyId,
  kind,
  posts,
  userId,
  canWrite,
  canModerate,
}: {
  familyId: string;
  kind: FamilyPostKind;
  posts: PostView[];
  userId: string;
  /** 새 글 쓰기 */
  canWrite: boolean;
  /** 리더·임원·관리자: 가족모임 편집, 남의 글 삭제 */
  canModerate: boolean;
}) {
  const { t } = useI18n();
  const c = t.community;
  const [open, setOpen] = useState(false);
  const label = { meeting: c.meetings, notice: c.familyNotices }[kind];
  const newLabel = { meeting: c.newMeeting, notice: c.newFamilyNotice }[kind];
  const empty = { meeting: c.noMeetings, notice: c.noFamilyNotices }[kind];
  const icon = { meeting: "🏡", notice: "📢" }[kind];
  return (
    <section className="card">
      <p className="label">
        {icon} {label}
      </p>
      {!canWrite && <p className="mt-1 text-xs text-muted">{c.leadersOnly}</p>}
      {canWrite &&
        (open ? (
          <PostForm familyId={familyId} initial={blank(kind)} onDone={() => setOpen(false)} />
        ) : (
          <button type="button" className="btn-ghost mt-3 w-full py-2" onClick={() => setOpen(true)}>
            <Fi name="edit" size={14} className="mr-1 align-[-0.15em]" />{newLabel}
          </button>
        ))}
      <ul className="mt-2 divide-y divide-line">
        {posts.map((p) => (
          <Post
            key={p.id}
            p={p}
            familyId={familyId}
            canEdit={canModerate}
            canDelete={p.author_id === userId || canModerate}
          />
        ))}
        {!posts.length && <li className="py-2 text-sm text-muted">{empty}</li>}
      </ul>
    </section>
  );
}
