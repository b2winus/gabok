import Link from "next/link";
import { AnnouncementList } from "@/components/WeekView";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { NEWS_CATEGORIES, isNewsCategory, normalizeWeek, type Announcement } from "@/lib/types";

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");

/** 소식: 분류별 모아보기 + 검색(글자·태그) */
export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const sp = await searchParams;
  const { t, lang } = await getT();
  const q = one(sp.q);
  const tag = one(sp.tag).replace(/^#/, "");
  const searching = !!(q || tag);
  const cat = isNewsCategory(sp.c) ? sp.c : searching ? null : "youth";

  const supabase = await createClient();
  const { data } = await supabase
    .from("weeks")
    .select("*")
    .eq("status", "published")
    .order("service_date", { ascending: false, nullsFirst: false })
    .limit(searching ? 200 : 12);
  const weeks = (data ?? []).map(normalizeWeek);

  const needle = q.toLowerCase();
  const match = (a: Announcement) =>
    (!cat || a.category === cat) &&
    (!tag || a.tags.includes(tag)) &&
    (!needle ||
      [a.title, a.summary, a.body, a.when, a.contact, a.place, a.address, ...a.tags].join(" ").toLowerCase().includes(needle));

  const groups = weeks
    .map((w) => ({ w, items: w.announcements.filter(match) }))
    .filter((x) => x.items.length);
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  // 자주 쓰인 태그
  const counts = new Map<string, number>();
  for (const w of weeks) for (const a of w.announcements) for (const t of a.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const popular = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t]) => t);

  const href = (params: Record<string, string | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/news?${s}` : "/news";
  };

  return (
    <div className="space-y-4">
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
        <h1 className="px-1 font-serif text-2xl font-bold">{cat ? t.cats[cat] : ""}</h1>
      )}

      {groups.map(({ w, items }) => (
        <section key={w.id} className="card">
          <Link href={`/weeks/${w.id}${cat ? `#${cat}` : ""}`} className="label hover:underline">
            {formatDate(w.service_date, lang) || w.title}
          </Link>
          <AnnouncementList items={items} t={t} />
        </section>
      ))}
      {!groups.length && <p className="card text-center text-sm text-muted">{searching ? t.news.notFound : t.news.noRecent}</p>}
    </div>
  );
}
