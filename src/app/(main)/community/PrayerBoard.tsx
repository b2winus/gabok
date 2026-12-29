"use client";
import Fi from "@/components/Fi";

import { useState, useTransition } from "react";
import { useI18n } from "@/components/I18nProvider";
import { formatDate } from "@/lib/format";
import type { Prayer, PrayerScope } from "@/lib/types";
import { deletePrayer, savePrayer } from "./actions";

export type PrayerView = Prayer & { author: string; recipient: string };
type Person = { id: string; name: string };

const SCOPES: PrayerScope[] = ["all", "family", "person"];

function PrayerForm({
  people,
  defaultRecipient,
  hasFamily,
  initial,
  id,
  onDone,
}: {
  people: Person[];
  defaultRecipient: string | null;
  hasFamily: boolean;
  initial?: PrayerView;
  id?: string;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const c = t.community;
  const [scope, setScope] = useState<PrayerScope>(initial?.scope ?? (hasFamily ? "family" : "all"));
  const [body, setBody] = useState(initial?.body ?? "");
  const [to, setTo] = useState(initial?.recipient_id ?? defaultRecipient ?? "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="mt-3 space-y-2 rounded-xl bg-paper p-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await savePrayer({ scope, body, recipient_id: scope === "person" ? to || null : null }, id);
          if ("error" in r && r.error) return setError(r.error);
          onDone();
        });
      }}
    >
      <textarea className="input min-h-28" placeholder={c.prayerPh} value={body} onChange={(e) => setBody(e.target.value)} required />
      <p className="pt-1 text-xs font-semibold text-muted">{c.toWhom}</p>
      <div className="flex flex-wrap gap-1.5">
        {SCOPES.map((s) => (
          <button
            key={s}
            type="button"
            disabled={s === "family" && !hasFamily}
            onClick={() => setScope(s)}
            className={`rounded-full border px-3 py-1 text-sm disabled:opacity-40 ${scope === s ? "border-accent bg-accent text-white" : "border-line bg-white"}`}
          >
            {s === "all" ? "🌐" : s === "family" ? "🏡" : "🔒"} {c.scope[s]}
          </button>
        ))}
      </div>
      {!hasFamily && <p className="text-xs text-muted">{c.noFamilyForPrayer}</p>}
      {scope === "person" && (
        <select className="input" value={to} onChange={(e) => setTo(e.target.value)} required>
          <option value="">—</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}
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

function Item({ p, userId, isAdmin, formProps }: { p: PrayerView; userId: string; isAdmin: boolean; formProps: Omit<Parameters<typeof PrayerForm>[0], "onDone"> }) {
  const { t, lang } = useI18n();
  const c = t.community;
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const mine = p.author_id === userId;
  if (editing) return <li className="py-2"><PrayerForm {...formProps} initial={p} id={p.id} onDone={() => setEditing(false)} /></li>;
  const badge =
    p.scope === "all"
      ? `🌐 ${c.scope.all}`
      : p.scope === "family"
        ? `🏡 ${c.scope.family}`
        : mine
          ? `🔒 ${c.toPerson(p.recipient)}`
          : `🔒 ${c.fromPerson(p.author)}`;
  return (
    <li className="py-3">
      <span
        className={`inline-block rounded-full px-2 py-0.5 text-[11px] ${
          p.scope === "person" ? "bg-rose-50 text-rose-700" : p.scope === "family" ? "bg-accent-soft text-accent" : "bg-amber-50 text-amber-700"
        }`}
      >
        {badge}
      </span>
      <p className="mt-1.5 whitespace-pre-line text-[15px] leading-7 text-ink/85">{p.body}</p>
      <div className="mt-1 flex items-center gap-3 text-xs text-muted">
        <span className="min-w-0 flex-1 truncate">
          {p.author} · {formatDate(p.created_at.slice(0, 10), lang, false)}
        </span>
        {mine && (
          <button type="button" className="underline" onClick={() => setEditing(true)}>
            {c.edit}
          </button>
        )}
        {(mine || (isAdmin && p.scope !== "person")) && (
          <button
            type="button"
            disabled={pending}
            className="underline"
            onClick={() => confirm(c.confirmDelete) && start(async () => void (await deletePrayer(p.id)))}
          >
            {c.remove}
          </button>
        )}
      </div>
    </li>
  );
}

/** 기도제목: 공개 범위를 골라 나눔 */
export default function PrayerBoard({
  prayers,
  people,
  userId,
  isAdmin,
  hasFamily,
  defaultRecipient,
}: {
  prayers: PrayerView[];
  people: Person[];
  userId: string;
  isAdmin: boolean;
  hasFamily: boolean;
  defaultRecipient: string | null;
}) {
  const { t } = useI18n();
  const c = t.community;
  const [open, setOpen] = useState(false);
  const formProps = { people, defaultRecipient, hasFamily };
  return (
    <section className="card">
      <p className="label"><Fi name="hands-heart" size={14} className="mr-1 align-[-0.15em]" />{c.prayer}</p>
      {open ? (
        <PrayerForm {...formProps} onDone={() => setOpen(false)} />
      ) : (
        <button type="button" className="btn-ghost mt-3 w-full py-2" onClick={() => setOpen(true)}>
          <Fi name="edit" size={14} className="mr-1 align-[-0.15em]" />{c.newPrayer}
        </button>
      )}
      <ul className="mt-2 divide-y divide-line">
        {prayers.map((p) => (
          <Item key={p.id} p={p} userId={userId} isAdmin={isAdmin} formProps={formProps} />
        ))}
        {!prayers.length && <li className="py-2 text-sm text-muted">{c.noPrayers}</li>}
      </ul>
    </section>
  );
}
