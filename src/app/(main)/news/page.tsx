import Link from "next/link";
import { AnnouncementList } from "@/components/WeekView";
import { OpenFromHash } from "@/components/ShareButton";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/auth";
import { postToAnnouncement } from "@/lib/calendar";
import { supersededKeys } from "@/lib/dedupe";
import PendingMark from "@/components/PendingMark";
import { formatDate } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { NEWS_CATEGORIES, atLeast, isNewsCategory, normalizeWeek, type Announcement, type CalendarEvent } from "@/lib/types";

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");

/** 소식: 분류별 모아보기 + 검색(글자·태그) */
export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const sp = await searchParams;
  const [{ t, lang }, { profile }] = await Promise.all([getT(), requireMember()]);
  const canPost = atLeast(profile, "officer");
  const q = one(sp.q);
  const tag = one(sp.tag).replace(/^#/, "");
  const searching = !!(q || tag);
  const cat = isNewsCategory(sp.c) ? sp.c : searching ? null : "youth";

  const supabase = await createClient();
  const [{ data }, { data: postRows }] = await Promise.all([
    supabase
      .from("weeks")
      .select("*")
      .eq("status", "published")
      .order("service_date", { ascending: false, nullsFirst: false })
      .limit(searching ? 200 : 12),
    // 소식·캘린더에서 바로 올린 공지 (최근 것부터)
    createAdminClient().from("events").select("*").order("created_at", { ascending: false }).limit(searching ? 300 : 60),
  ]);
  const weeks = (data ?? []).map(normalizeWeek);
  const whenOf = (r: CalendarEvent) =>
    // 하루 일정은 날짜 칩으로 충분, 여러 날이면 기간을 적어 줌
    r.start_date && r.end_date && r.end_date > r.start_date ? `${formatDate(r.start_date, lang)} ~ ${formatDate(r.end_date, lang)}` : "";
  const posts = ((postRows ?? []) as CalendarEvent[]).map((r) => ({ id: r.id, a: postToAnnouncement(r, whenOf(r)) }));

  const needle = q.toLowerCase();
  const match = (a: Announcement) =>
    (!cat || a.category === cat) &&
    (!tag || a.tags.includes(tag)) &&
    (!needle ||
      [a.title, a.summary, a.body, a.when, a.contact, a.place, a.address, ...a.tags].join(" ").toLowerCase().includes(needle));

  // 같은 공지가 여러 주보에 실렸으면 가장 새것만 (지난 것은 새 주보가 이어받음)
  const old = supersededKeys(weeks);
  const groups = weeks
    .map((w) => ({ w, items: w.announcements.filter((a, i) => !old.has(`${w.id}:${i}`) && match(a)) }))
    .filter((x) => x.items.length);
  const myPosts = posts.filter((p) => match(p.a)).slice(0, searching ? 100 : 20);
  const total = groups.reduce((n, g) => n + g.items.length, 0) + myPosts.length;

  // 자주 쓰인 태그
  const counts = new Map<string, number>();
  for (const a of [...weeks.flatMap((w) => w.announcements), ...posts.map((p) => p.a)])
    for (const t of a.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const popular = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t]) => t);

  const href = (params: Record<string, string | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/news?${s}` : "/news";
  };

  return (
    <div className="space-y-4">
      <OpenFromHash />
      <form action="/news" className="flex gap-2 pt-2">
        <input name="q" defaultValue={q} placeholder={t.news.placeholder} className="input" />
        {cat && <input type="hidden" name="c" value={cat} />}
        <button className="btn shrink-0">{t.news.search}</button>
      </form>

      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4">
        {searching && (
          <Link href={href({ q, tag })} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${!cat ? "border-accent bg-accent text-white" : "border-line bg-white"}`}>
            {t.news.all}
          </Link>
        )}
        {NEWS_CATEGORIES.map((c) => (
          <Link
            key={c.value}
            href={href({ c: c.value, q, tag })}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${
              c.value === cat ? "border-accent bg-accent text-white" : "border-line bg-white"
            }`}
          >
            {c.icon} {t.cats[c.value]}
          </Link>
        ))}
      </div>

      {popular.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {popular.map((t) => (
            <Link
              key={t}
              href={t === tag ? href({ c: cat, q }) : href({ c: cat, q, tag: t })}
              className={`rounded-full px-2.5 py-1 text-xs ${t === tag ? "bg-accent text-white" : "bg-white text-accent"}`}
            >
              #{t}
            </Link>
          ))}
        </div>
      )}

      {searching ? (
        <p className="px-1 text-sm text-muted">
          {tag && <b className="text-accent">#{tag} </b>}
          {q && <b className="text-ink">“{q}” </b>}
          {t.news.results(total)} ·{" "}
          <Link href={href({ c: cat })} className="underline">
            {t.news.clear}
          </Link>
        </p>
      ) : (
        <div className="flex items-center justify-between gap-2 px-1">
          <h1 className="font-serif text-2xl font-bold">{cat ? t.cats[cat] : ""}</h1>
          {canPost && (
            <Link href={`/calendar/event?from=news&c=${cat ?? "youth"}`} className="btn relative py-1.5">
              + {t.news.write}
              <PendingMark />
            </Link>
          )}
        </div>
      )}

      {myPosts.length > 0 && (
        <section className="card">
          <p className="label">{t.news.posted}</p>
          <ul className="divide-y divide-line">
            {myPosts.map((p) => (
              <li key={p.id} className="flex items-start gap-2">
                <div className="min-w-0 flex-1"><AnnouncementList items={[p.a]} t={t} sharePath={`/news?c=${p.a.category}`} anchors={[`e-${p.id}`]} reactKeys={[`event|${p.id}`]} /></div>
                {canPost && (
                  <Link href={`/calendar/event?from=news&id=${p.id}`} className="mt-6 shrink-0 text-xs text-accent underline underline-offset-2">
                    {t.cal.edit}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.map(({ w, items }) => (
        <section key={w.id} className="card">
          <Link href={`/weeks/${w.id}${cat ? `#${cat}` : ""}`} className="label hover:underline">
            {formatDate(w.service_date, lang) || w.title}
          </Link>
          <AnnouncementList items={items} t={t} sharePath={`/weeks/${w.id}`} anchors={items.map((a) => `a${w.announcements.indexOf(a)}`)} reactKeys={items.map((a) => `week|${w.id}|${w.announcements.indexOf(a)}`)} />
        </section>
      ))}
      {!groups.length && !myPosts.length && <p className="card text-center text-sm text-muted">{searching ? t.news.notFound : t.news.noRecent}</p>}
    </div>
  );
}
