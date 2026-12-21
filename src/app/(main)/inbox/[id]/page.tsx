import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { LOCALE } from "@/lib/i18n";
import RichText from "@/components/Embeds";
import InboxDelete from "../InboxDelete";
import Composer from "./Composer";
import Reactions from "@/components/Reactions";
import AutoRefresh from "./AutoRefresh";

type Row = { id: string; from_id: string; to_id: string; title: string; body: string; path: string; note: string; read_at: string | null; created_at: string };

/** 한 회원과 주고받은 메시지 */
export default async function ConversationPage({ params }: PageProps<"/inbox/[id]">) {
  const { id: other } = await params;
  if (!/^[0-9a-f-]{36}$/.test(other)) notFound();
  const { userId } = await requireMember();
  if (other === userId) notFound();
  const { t, lang } = await getT();
  const admin = createAdminClient();
  const [{ data: person }, { data }] = await Promise.all([
    admin.from("profiles").select("id, name, nickname").eq("id", other).maybeSingle(),
    admin
      .from("shares")
      .select("id, from_id, to_id, title, body, path, note, read_at, created_at")
      .or(`and(from_id.eq.${userId},to_id.eq.${other}),and(from_id.eq.${other},to_id.eq.${userId})`)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  if (!person) notFound();
  const rows = ((data ?? []) as Row[]).reverse();
  if (rows.some((r) => r.to_id === userId && !r.read_at))
    await admin.from("shares").update({ read_at: new Date().toISOString() }).eq("to_id", userId).eq("from_id", other).is("read_at", null);
  const name = (person.nickname || person.name || "") as string;
  const day = (s: string) => new Date(s).toLocaleDateString(LOCALE[lang], { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short" });
  const time = (s: string) => new Date(s).toLocaleTimeString(LOCALE[lang], { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col gap-3 pt-2">
      <AutoRefresh />
      <div className="flex items-center gap-2 px-1">
        <Link href="/inbox" className="text-sm text-muted hover:text-ink">
          ‹ {t.inbox.back}
        </Link>
        <h1 className="ml-2 truncate font-serif text-xl font-bold">{name}</h1>
      </div>
      <ol className="flex flex-1 flex-col gap-1.5">
        {rows.map((r, i) => {
          const mine = r.from_id === userId;
          const newDay = i === 0 || day(rows[i - 1].created_at) !== day(r.created_at);
          return (
            <li key={r.id} className="flex flex-col">
              {newDay && <p className="my-2 text-center text-xs text-muted">{day(r.created_at)}</p>}
              <div className={`group flex items-end gap-1.5 ${mine ? "flex-row-reverse" : ""}`}>
                <div className="max-w-[80%]">
                <Reactions target={`dm|${r.id}`} align={mine ? "right" : "left"}>
                <div className={`rounded-2xl px-3.5 py-2 text-[15px] leading-6 ${mine ? "rounded-br-md bg-accent text-white" : "rounded-bl-md border border-line bg-white"}`}>
                  {r.path ? (
                    <div className="space-y-1.5">
                      {r.note && <p className="whitespace-pre-line break-words">{r.note}</p>}
                      <Link href={r.path} className={`block rounded-xl p-2.5 ${mine ? "bg-white/15" : "bg-paper"}`}>
                        <span className={`block text-[11px] ${mine ? "text-white/80" : "text-muted"}`}>🔗 {t.inbox.shared}</span>
                        <span className="block font-semibold">{r.title}</span>
                        {r.body && <span className={`mt-0.5 line-clamp-3 block whitespace-pre-line text-sm ${mine ? "text-white/85" : "text-ink/70"}`}>{r.body}</span>}
                      </Link>
                    </div>
                  ) : (
                    <div className="whitespace-pre-line break-words">
                      <RichText text={r.body} linkClass={mine ? "text-white underline" : "text-accent"} />
                    </div>
                  )}
                </div>
                </Reactions>
                </div>
                <span className="shrink-0 pb-0.5 text-[10px] text-muted">{time(r.created_at)}</span>
                {(mine || r.path) && (
                  <InboxDelete id={r.id} compact />
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <Composer to={other} />
    </div>
  );
}
