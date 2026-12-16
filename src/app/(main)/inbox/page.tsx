import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { LOCALE } from "@/lib/i18n";
import InboxDelete from "./InboxDelete";
import NotifySettings from "@/components/NotifySettings";
import { prefsOf } from "@/lib/push";

type Row = { id: string; title: string; body: string; path: string; note: string; read_at: string | null; created_at: string; profiles: { name: string; nickname: string | null } | null };

/** 받은 소식함: 다른 회원이 보내 준 공지·주보 */
export default async function InboxPage() {
  const { userId, profile } = await requireMember();
  const { t, lang } = await getT();
  const admin = createAdminClient();
  const { data } = await admin
    .from("shares")
    .select("id, title, body, path, note, read_at, created_at, profiles!shares_from_id_fkey(name, nickname)")
    .eq("to_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as Row[];
  // 열어 봤으면 읽음으로
  if (rows.some((r) => !r.read_at)) await admin.from("shares").update({ read_at: new Date().toISOString() }).eq("to_id", userId).is("read_at", null);
  const when = (s: string) => new Date(s).toLocaleString(LOCALE[lang], { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-4 pt-2">
      <h1 className="px-1 font-serif text-2xl font-bold">📥 {t.inbox.title}</h1>
      <NotifySettings compact initial={prefsOf((profile as unknown as { notify?: unknown }).notify)} />
      {rows.length === 0 && <p className="card text-sm text-muted">{t.inbox.empty}</p>}
      {rows.map((r) => (
        <article key={r.id} className={`card space-y-2 ${r.read_at ? "" : "border-accent/40 bg-accent-soft/30"}`}>
          <p className="flex items-baseline gap-2 text-sm">
            {!r.read_at && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />}
            <span className="font-semibold">{r.profiles?.nickname || r.profiles?.name || ""}</span>
            <span className="text-xs text-muted">{t.inbox.sent} · {when(r.created_at)}</span>
            <span className="ml-auto">
              <InboxDelete id={r.id} />
            </span>
          </p>
          {r.note && <p className="rounded-xl bg-paper px-3 py-2 text-[15px]">💬 {r.note}</p>}
          <Link href={r.path} className="block rounded-xl border border-line p-3 hover:border-accent/40">
            <p className="font-semibold">{r.title}</p>
            {r.body && <p className="mt-1 line-clamp-4 whitespace-pre-line text-sm text-ink/70">{r.body}</p>}
            <p className="mt-2 text-sm text-accent">{t.inbox.open} →</p>
          </Link>
        </article>
      ))}
    </div>
  );
}
