import Link from "next/link";
import { AnnouncementList } from "@/components/WeekView";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { NEWS_CATEGORIES, isNewsCategory, normalizeWeek } from "@/lib/types";

/** 분류별 소식 모아보기: 최근 게시된 주보들에서 해당 분류 광고만 */
export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const sp = await searchParams;
  const cat = isNewsCategory(sp.c) ? sp.c : "youth";
  const current = NEWS_CATEGORIES.find((c) => c.value === cat)!;

  const supabase = await createClient();
  const { data } = await supabase
    .from("weeks")
    .select("*")
    .eq("status", "published")
    .order("service_date", { ascending: false, nullsFirst: false })
    .limit(12);
  const weeks = (data ?? [])
    .map(normalizeWeek)
    .map((w) => ({ w, items: w.announcements.filter((a) => a.category === cat) }))
    .filter((x) => x.items.length);

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pt-2">
        {NEWS_CATEGORIES.map((c) => (
          <Link
            key={c.value}
            href={`/news?c=${c.value}`}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${
              c.value === cat ? "border-accent bg-accent text-white" : "border-line bg-white"
            }`}
          >
            {c.icon} {c.label}
          </Link>
        ))}
      </div>
      <h1 className="px-1 font-serif text-2xl font-bold">{current.label}</h1>
      {weeks.map(({ w, items }) => (
        <section key={w.id} className="card">
          <Link href={`/weeks/${w.id}#${cat}`} className="label hover:underline">
            {formatDate(w.service_date) || w.title}
          </Link>
          <AnnouncementList items={items} />
        </section>
      ))}
      {!weeks.length && <p className="card text-center text-sm text-muted">최근 소식이 없어요.</p>}
    </div>
  );
}
