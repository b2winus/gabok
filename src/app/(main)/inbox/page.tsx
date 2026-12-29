import Fi from "@/components/Fi";
import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { LOCALE } from "@/lib/i18n";
import NotifySettings from "@/components/NotifySettings";
import { prefsOf } from "@/lib/push";
import NewMessage from "./NewMessage";

type Row = { id: string; from_id: string; to_id: string; title: string; body: string; path: string; note: string; read_at: string | null; created_at: string };

/** 메시지: 회원마다 대화 하나씩 (1:1 메시지 + 공유받은 공지) */
export default async function InboxPage() {
  const { userId, profile } = await requireMember();
  const { t, lang } = await getT();
  const admin = createAdminClient();
  const { data } = await admin
    .from("shares")
    .select("id, from_id, to_id, title, body, path, note, read_at, created_at")
    .or(`to_id.eq.${userId},from_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(600);
  const rows = (data ?? []) as Row[];
  const convs = new Map<string, { last: Row; unread: number }>();
  for (const r of rows) {
    const other = r.from_id === userId ? r.to_id : r.from_id;
    const c = convs.get(other) ?? { last: r, unread: 0 };
    if (r.to_id === userId && !r.read_at) c.unread++;
    convs.set(other, c);
  }
  const ids = [...convs.keys()];
  const { data: people } = ids.length ? await admin.from("profiles").select("id, name, nickname").in("id", ids) : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id as string, (p.nickname || p.name || "") as string]));
  const when = (s: string) => {
    const d = new Date(s);
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }) === d.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
    return d.toLocaleString(LOCALE[lang], today ? { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" } : { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });
  };
  const preview = (r: Row) => {
    const text = r.path ? `🔗 ${[r.note, r.title].filter(Boolean).join(" · ")}` : r.body;
    return (r.from_id === userId ? `${t.inbox.me}: ` : "") + text;
  };

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between px-1">
        <h1 className="font-serif text-2xl font-bold"><Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />{t.inbox.title}</h1>
        <NewMessage />
      </div>
      <NotifySettings compact initial={prefsOf((profile as unknown as { notify?: unknown }).notify)} />
      {convs.size === 0 && <p className="card text-sm text-muted">{t.inbox.empty}</p>}
      {convs.size > 0 && (
        <ul className="card divide-y divide-line p-0">
          {[...convs.entries()].map(([other, c]) => {
            const name = nameOf.get(other) || "?";
            return (
              <li key={other}>
                <Link href={`/inbox/${other}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent">{name.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={`truncate ${c.unread ? "font-bold" : "font-semibold"}`}>{name}</span>
                      <span className="ml-auto shrink-0 text-xs text-muted">{when(c.last.created_at)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={`truncate text-sm ${c.unread ? "text-ink" : "text-muted"}`}>{preview(c.last)}</span>
                      {c.unread > 0 && (
                        <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{c.unread > 99 ? "99+" : c.unread}</span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
