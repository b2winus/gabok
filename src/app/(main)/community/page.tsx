import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import Link from "next/link";
import { atLeast, gradeOf, type Family, type FamilyMessage, type FamilyPost, type OfficerNotice, type Prayer, type Profile } from "@/lib/types";
import { canChatFamily, canEditMeetings, canViewFamily } from "@/lib/family";
import FamilyPosts, { type PostView } from "./FamilyPosts";
import FamilyChat from "./FamilyChat";
import PrayerBoard, { type PrayerView } from "./PrayerBoard";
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

export default async function CommunityPage({ searchParams }: PageProps<"/community">) {
  const { profile, userId } = await requireGrade("youth");
  const sp = await searchParams;
  const { t, lang } = await getT();
  const c = t.community;
  const admin = createAdminClient();
  const isOfficer = atLeast(profile, "officer");
  const who = { userId, profile };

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
  const officers = all.filter((p) => atLeast(p, "officer"));

  // 볼 수 있는 가족: 임원 이상은 모두, 나머지는 내 가족과 내가 맡은 가족만
  const visible = families.filter((f) => canViewFamily(who, f));
  const mine = families.find((f) => f.id === profile.family_id);
  const sel =
    visible.find((f) => f.id === sp.f) ?? mine ?? visible.find((f) => f.leader_id === userId) ?? (isOfficer ? visible[0] : undefined);

  const nameOf = (id: string | null) => (id && byId.get(id)?.name) || "";
  const canChat = !!sel && canChatFamily(who, sel);
  // 기도제목: 전체 공개 + 내가 속한(맡은) 가족에 나눈 것 + 나에게 나눈 것 + 내가 쓴 것
  const prayerFamilies = families.filter((f) => f.id === profile.family_id || f.leader_id === userId);
  const prayerOr = [
    "scope.eq.all",
    `author_id.eq.${userId}`,
    `recipient_id.eq.${userId}`,
    ...(prayerFamilies.length ? [`and(scope.eq.family,family_id.in.(${prayerFamilies.map((f) => f.id).join(",")}))`] : []),
  ].join(",");

  const [postsRes, chatRes, prayersRes] = await Promise.all([
    sel
      ? admin.from("family_posts").select("*").eq("family_id", sel.id).order("created_at", { ascending: false }).limit(200)
      : Promise.resolve({ data: [] }),
    canChat
      ? admin.from("family_messages").select("*").eq("family_id", sel!.id).order("created_at", { ascending: false }).limit(100)
      : Promise.resolve({ data: [] }),
    admin.from("prayers").select("*").or(prayerOr).order("created_at", { ascending: false }).limit(100),
  ]);
  const posts: PostView[] = ((postsRes.data ?? []) as FamilyPost[]).map((p) => ({ ...p, author: nameOf(p.author_id) }));
  const chat = ((chatRes.data ?? []) as FamilyMessage[]).reverse();
  const prayers: PrayerView[] = ((prayersRes.data ?? []) as Prayer[]).map((p) => ({ ...p, author: nameOf(p.author_id), recipient: nameOf(p.recipient_id) }));
  const names = Object.fromEntries(all.map((p) => [p.id, p.nickname ? `${p.name} (${p.nickname})` : p.name]));
  const myLeader = mine?.leader_id && mine.leader_id !== userId ? mine.leader_id : null;
  const recipients = all
    .filter((p) => p.id !== userId)
    .sort((a, b) => Number(b.id === myLeader) - Number(a.id === myLeader))
    .map((p) => ({ id: p.id, name: p.name }));
  const ofKind = (k: FamilyPost["kind"]) => posts.filter((p) => p.kind === k);
  const meetings = ofKind("meeting").sort((a, b) => (b.meet_date ?? "").localeCompare(a.meet_date ?? ""));
  const moderate = !!sel && canEditMeetings(who, sel);
  const isLeaderOf = !!sel && sel.leader_id === userId;
  const members = sel ? membersOf(sel.id).filter((p) => p.id !== sel.leader_id) : [];

  return (
    <div className="space-y-5">
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">{c.title}</h1>

      {visible.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          <span className="mr-1 text-xs text-muted">{c.pickFamily}</span>
          {visible.map((f) => (
            <Link
              key={f.id}
              href={`/community?f=${f.id}`}
              className={`rounded-full border px-3 py-1 text-sm ${sel?.id === f.id ? "border-accent bg-accent text-white" : "border-line bg-white text-muted"}`}
            >
              {f.name}
              {f.id === profile.family_id ? " ★" : ""}
            </Link>
          ))}
        </div>
      )}

      {!sel ? (
        <section className="card">
          <p className="label">{c.myFamily}</p>
          <p className="mt-2 text-sm text-muted">{c.noFamily}</p>
        </section>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 md:items-start">
          <div className="space-y-5">
            <section className="card">
              <p className="label">{sel.id === profile.family_id ? c.myFamily : isLeaderOf ? c.myFamilies : c.meetings}</p>
              <h2 className="mt-2 font-serif text-xl font-bold">
                {sel.name} <span className="text-sm font-normal text-muted">{c.members(membersOf(sel.id).length)}</span>
              </h2>
              <p className="mt-0.5 text-xs text-muted">🔒 {c.onlyFamily}</p>
              <ul className="mt-2 divide-y divide-line">
                {sel.leader_id && byId.get(sel.leader_id) && (
                  <PersonRow p={byId.get(sel.leader_id)!} t={t} contact={sel.leader_id !== userId} />
                )}
                {members.map((p) => (
                  // 리더는 가족원에게 연락, 관리자는 모두
                  <PersonRow key={p.id} p={p} t={t} contact={p.id !== userId && (isLeaderOf || atLeast(profile, "admin"))} />
                ))}
                {!members.length && <li className="py-2 text-sm text-muted">{c.noMembers}</li>}
              </ul>
            </section>
            <FamilyPosts familyId={sel.id} kind="notice" posts={ofKind("notice")} userId={userId} canWrite={moderate} canModerate={moderate} />
            <FamilyPosts familyId={sel.id} kind="meeting" posts={meetings} userId={userId} canWrite={moderate} canModerate={moderate} />
          </div>
          <div className="space-y-5 md:sticky md:top-20">
            {canChat && <FamilyChat key={sel.id} familyId={sel.id} userId={userId} names={names} initial={chat} hasMore={chat.length === 100} />}
          </div>
        </div>
      )}

      <PrayerBoard
        prayers={prayers}
        people={recipients}
        userId={userId}
        isAdmin={atLeast(profile, "admin")}
        hasFamily={!!profile.family_id}
        defaultRecipient={myLeader}
      />

      {isOfficer && (
        <div className="grid gap-5 md:grid-cols-2 md:items-start">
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
  );
}
