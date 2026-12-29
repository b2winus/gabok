import Fi from "@/components/Fi";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import Link from "next/link";
import { atLeast, gradeOf, type Family, type FamilyMessage, type FamilyPost, type Prayer, type Profile } from "@/lib/types";
import { canChatFamily, canEditMeetings, canViewFamily } from "@/lib/family";
import FamilyPosts, { type PostView } from "./FamilyPosts";
import FamilyChat from "./FamilyChat";
import PrayerBoard, { type PrayerView } from "./PrayerBoard";
import { nanumDict, type Dict } from "@/lib/i18n";
import { I18nProvider } from "@/components/I18nProvider";
import LessonList, { LESSON_ROW } from "./learn/LessonList";
import { SQUARE_COLUMNS, toView } from "@/lib/square";
import { Avatar } from "@/components/Square";
import type { Lesson } from "@/lib/learn";

type Person = Pick<Profile, "id" | "name" | "nickname" | "phone" | "grade" | "role" | "family_id">;

function PersonRow({ p, t, contact, dm = false }: { p: Person; t: Dict; contact: boolean; dm?: boolean }) {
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
      {(dm || (contact && p.phone)) && (
        <div className="flex shrink-0 gap-1.5">
          {dm && (
            <Link href={`/inbox/${p.id}`} className="btn-ghost px-3 py-1.5 text-xs" aria-label={t.inbox.title}>
              <Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />            </Link>
          )}
          {contact && p.phone && (
            <>
          <a href={`tel:${p.phone}`} className="btn-ghost px-3 py-1.5 text-xs">
            {t.community.call}
          </a>
          <a href={`sms:${p.phone}`} className="btn-ghost px-3 py-1.5 text-xs">
            {t.community.text}
          </a>
            </>
          )}
        </div>
      )}
    </li>
  );
}

export default async function CommunityPage({ searchParams }: PageProps<"/community">) {
  const { profile, userId } = await requireGrade("youth");
  const sp = await searchParams;
  const { t: base, lang } = await getT();
  const admin = createAdminClient();
  const isOfficer = atLeast(profile, "officer");
  const who = { userId, profile };

  const [{ data: fams }, { data: people }] = await Promise.all([
    admin.from("families").select("*").order("sort").order("name"),
    admin
      .from("profiles")
      .select("id, name, nickname, phone, grade, role, family_id")
      .or("approved.eq.true,role.eq.admin")
      .order("name")
  ]);
  const families = (fams ?? []) as Family[];
  const all = (people ?? []) as Person[];
  const byId = new Map(all.map((p) => [p.id, p]));
  const membersOf = (fid: string) => all.filter((p) => p.family_id === fid);

  // 볼 수 있는 가족: 임원 이상은 모두, 나머지는 내 가족과 내가 맡은 가족만
  const visible = families.filter((f) => canViewFamily(who, f));
  const mine = families.find((f) => f.id === profile.family_id);
  const sel =
    visible.find((f) => f.id === sp.f) ?? mine ?? visible.find((f) => f.leader_id === userId) ?? (isOfficer ? visible[0] : undefined);

  // 나눔터(성도 소그룹)를 보거나, 아직 소그룹이 없는 성도면 '가족' 대신 '나눔터'로
  const nanum = sel ? sel.kind === "nanum" : gradeOf(profile) === "member";
  const t = nanum ? nanumDict(lang) : base;
  const c = t.community;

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

  const [postsRes, chatRes, prayersRes, lessonsRes, squareRes] = await Promise.all([
    sel
      ? admin.from("family_posts").select("*").eq("family_id", sel.id).order("created_at", { ascending: false }).limit(200)
      : Promise.resolve({ data: [] }),
    canChat
      ? admin.from("family_messages").select("*").eq("family_id", sel!.id).order("created_at", { ascending: false }).limit(100)
      : Promise.resolve({ data: [] }),
    admin.from("prayers").select("*").or(prayerOr).order("created_at", { ascending: false }).limit(100),
    // 배움터 최근 글 (표가 아직 없으면 비어 있음)
    admin.from("lessons").select(LESSON_ROW).order("created_at", { ascending: false }).limit(3),
    // 광장 최근 이야기
    admin.from("square_posts").select(SQUARE_COLUMNS).is("root_id", null).eq("deleted", false).order("last_at", { ascending: false }).limit(3),
  ]);
  const square = ((squareRes.data ?? []) as unknown as Parameters<typeof toView>[0][]).map(toView);
  const lessons = (lessonsRes.data ?? []) as Pick<Lesson, "id" | "category" | "title" | "summary" | "images" | "files" | "created_at">[];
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
  // 가족 연락처: 같은 가족, 그 가족 리더, 관리자만 열람
  const showContacts = !!sel && (sel.id === profile.family_id || isLeaderOf || atLeast(profile, "admin"));
  // 메시지는 청년급 이상이면 같은 가족에게 보낼 수 있음 (새가족 제외)
  const canDm = atLeast(profile, "youth") && (profile.approved || profile.role === "admin");
  const members = sel ? membersOf(sel.id).filter((p) => p.id !== sel.leader_id) : [];

  return (
    <I18nProvider lang={lang} nanum={nanum}>
    <div className="space-y-5">
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">{c.title}</h1>

      {/* 배움터: 성경·신앙 교육 글 */}
      <section className="card relative overflow-hidden">
        <span aria-hidden className="pointer-events-none absolute -right-4 -top-6 text-7xl opacity-10">📖</span>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="label">{t.learn.sub}</p>
            <h2 className="mt-1 font-serif text-xl font-bold">{t.learn.title}</h2>
          </div>
          {isOfficer && (
            <Link href="/community/learn/edit" className="shrink-0 text-sm text-accent">
              {t.learn.write}
            </Link>
          )}
        </div>
        {lessons.length ? (
          <div className="mt-1">
            <LessonList rows={lessons} t={t} lang={lang} />
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">{t.learn.empty}</p>
        )}
        <Link href="/community/learn" className="btn-ghost mt-2 w-full">
          {t.learn.more} →
        </Link>
      </section>

      {/* 광장: 회원 누구나 쓰는 이야기 */}
      <section className="card relative overflow-hidden">
        <span aria-hidden className="pointer-events-none absolute -right-4 -top-6 text-7xl opacity-10">🏛️</span>
        <p className="label">{t.square.sub}</p>
        <h2 className="mt-1 font-serif text-xl font-bold">{t.square.title}</h2>
        {square.length ? (
          <ul className="mt-1 divide-y divide-line">
            {square.map((p) => (
              <li key={p.id}>
                <Link href={`/community/square/${p.id}`} className="flex items-start gap-2.5 py-3 hover:opacity-80">
                  <Avatar name={p.name} small />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted">{p.name}</p>
                    <p className="line-clamp-2 text-sm leading-6">{p.body}</p>
                  </div>
                  {p.reply_count > 0 && <span className="shrink-0 text-xs text-accent"><Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />{p.reply_count}</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">{t.square.empty}</p>
        )}
        <Link href="/community/square" className="btn-ghost mt-2 w-full">
          {t.square.go} →
        </Link>
      </section>

      {visible.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          <span className="mr-1 text-xs text-muted">{c.pickFamily}</span>
          {visible.map((f) => (
            <Link
              key={f.id}
              href={`/community?f=${f.id}`}
              className={`rounded-full border px-3 py-1 text-sm ${sel?.id === f.id ? "border-accent bg-accent text-white" : "border-line bg-white text-muted"}`}
            >
              {f.kind === "nanum" && <span className="mr-1 text-xs opacity-70">{lang === "ko" ? "나눔터" : "🌿"}</span>}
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
              <p className="label">{showContacts ? c.familyContacts : c.meetings}</p>
              <h2 className="mt-2 font-serif text-xl font-bold">
                {sel.name} <span className="text-sm font-normal text-muted">{c.members(membersOf(sel.id).length)}</span>
              </h2>
              <p className="mt-0.5 text-xs text-muted"><Fi name="lock" size={14} className="mr-1 align-[-0.15em]" />{c.onlyFamily}</p>
              <ul className="mt-2 divide-y divide-line">
                {sel.leader_id && byId.get(sel.leader_id) && (
                  <PersonRow p={byId.get(sel.leader_id)!} t={t} contact={showContacts && sel.leader_id !== userId} dm={canDm && sel.leader_id !== userId} />
                )}
                {members.map((p) => (
                  <PersonRow key={p.id} p={p} t={t} contact={showContacts && p.id !== userId} dm={canDm && p.id !== userId} />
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

    </div>
    </I18nProvider>
  );
}
