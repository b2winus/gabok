import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { atLeast, gradeOf, type Family, type OfficerNotice, type Profile } from "@/lib/types";
import { formatDate } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import NoticeForm, { DeleteNotice } from "./NoticeForm";

type Person = Pick<Profile, "id" | "name" | "nickname" | "phone" | "grade" | "role" | "family_id">;

function PersonRow({ p, t, contact }: { p: Person; t: Dict; contact: boolean }) {
  const g = gradeOf(p);
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-serif text-sm font-bold text-accent">
        {(p.nickname || p.name || "?").slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {p.name}
          {p.nickname && <span className="ml-1 text-sm font-normal text-muted">({p.nickname})</span>}
          {g !== "youth" && g !== "newcomer" && (
            <span className="ml-1.5 rounded bg-paper px-1.5 py-0.5 align-middle text-[11px] text-gold">{t.grades[g]}</span>
          )}
        </p>
        {contact && p.phone && <p className="text-xs text-muted">{p.phone}</p>}
      </div>
      {contact && p.phone && (
        <div className="flex shrink-0 gap-1.5">
          <a href={`tel:${p.phone}`} className="btn-ghost px-3 py-1.5 text-xs">
            {t.community.call}
          </a>
          <a href={`sms:${p.phone}`} className="btn-ghost px-3 py-1.5 text-xs">
            {t.community.text}
          </a>
        </div>
      )}
    </li>
  );
}

export default async function CommunityPage() {
  const { profile, userId } = await requireGrade("youth");
  const { t, lang } = await getT();
  const c = t.community;
  const admin = createAdminClient();
  const isOfficer = atLeast(profile, "officer");

  const [{ data: fams }, { data: people }, notices] = await Promise.all([
    admin.from("families").select("*").order("sort").order("name"),
    admin
      .from("profiles")
      .select("id, name, nickname, phone, grade, role, family_id")
      .or("approved.eq.true,role.eq.admin")
      .order("name"),
    isOfficer
      ? admin.from("officer_notices").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [] as OfficerNotice[] }),
  ]);
  const families = (fams ?? []) as Family[];
  const all = (people ?? []) as Person[];
  const byId = new Map(all.map((p) => [p.id, p]));
  const membersOf = (fid: string) => all.filter((p) => p.family_id === fid);

  const mine = families.find((f) => f.id === profile.family_id);
  const led = families.filter((f) => f.leader_id === userId);
  const officers = all.filter((p) => atLeast(p, "officer"));

  return (
    <div className="space-y-5">
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">{c.title}</h1>

      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <div className="space-y-5">
          {/* 우리 가족: 이름만, 리더 연락처는 보임 */}
          <section className="card">
            <p className="label">{c.myFamily}</p>
            {mine ? (
              <>
                <h2 className="mt-2 font-serif text-xl font-bold">{mine.name}</h2>
                <ul className="mt-2 divide-y divide-line">
                  {mine.leader_id && byId.get(mine.leader_id) && (
                    <PersonRow p={byId.get(mine.leader_id)!} t={t} contact={mine.leader_id !== userId} />
                  )}
                  {membersOf(mine.id)
                    .filter((p) => p.id !== mine.leader_id)
                    .map((p) => (
                      <PersonRow key={p.id} p={p} t={t} contact={false} />
                    ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted">{c.noFamily}</p>
            )}
          </section>

          {/* 리더: 맡은 가족원 연락 */}
          {led.map((f) => {
            const list = membersOf(f.id).filter((p) => p.id !== userId);
            return (
              <section key={f.id} className="card border-accent/25">
                <p className="label">{c.myFamilies}</p>
                <h2 className="mt-2 font-serif text-xl font-bold">
                  {f.name} <span className="text-sm font-normal text-muted">{c.members(list.length)}</span>
                </h2>
                <ul className="mt-2 divide-y divide-line">
                  {list.map((p) => (
                    <PersonRow key={p.id} p={p} t={t} contact />
                  ))}
                  {!list.length && <li className="py-2 text-sm text-muted">{c.noMembers}</li>}
                </ul>
              </section>
            );
          })}
        </div>

        {isOfficer && (
          <div className="space-y-5">
            <section className="card">
              <p className="label">{c.notices}</p>
              <NoticeForm />
              <ul className="mt-3 divide-y divide-line">
                {(notices.data as OfficerNotice[]).map((n) => (
                  <li key={n.id} className="py-3">
                    <div className="flex items-start gap-2">
                      <h3 className="min-w-0 flex-1 font-semibold">
                        {n.pinned && <span className="mr-1">📌</span>}
                        {n.title}
                      </h3>
                      {(n.author_id === userId || atLeast(profile, "admin")) && <DeleteNotice id={n.id} />}
                    </div>
                    {n.body && <p className="mt-1 whitespace-pre-line text-[15px] leading-7 text-ink/85">{n.body}</p>}
                    <p className="mt-1 text-xs text-muted">
                      {(n.author_id && byId.get(n.author_id)?.name) || ""} · {formatDate(n.created_at.slice(0, 10), lang, false)}
                    </p>
                  </li>
                ))}
                {!notices.data?.length && <li className="py-2 text-sm text-muted">{c.noNotices}</li>}
              </ul>
            </section>

            <section className="card">
              <p className="label">{c.officers}</p>
              <ul className="mt-2 divide-y divide-line">
                {officers.map((p) => (
                  <PersonRow key={p.id} p={p} t={t} contact={p.id !== userId} />
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
