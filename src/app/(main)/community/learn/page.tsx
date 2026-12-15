import Link from "next/link";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { atLeast } from "@/lib/types";
import { LESSON_CATEGORIES, LESSON_ICONS, isLessonCategory, lessonTarget, type Lesson } from "@/lib/learn";
import { commentCounts } from "@/app/(main)/calendar/comment-actions";
import LessonList, { LESSON_ROW } from "./LessonList";

export default async function LearnPage({ searchParams }: PageProps<"/community/learn">) {
  const { profile } = await requireGrade("youth");
  const sp = await searchParams;
  const cat = isLessonCategory(sp.c) ? sp.c : null;
  const { t, lang } = await getT();
  let q = createAdminClient().from("lessons").select(LESSON_ROW).order("created_at", { ascending: false }).limit(300);
  if (cat) q = q.eq("category", cat);
  const { data } = await q;
  const rows = (data ?? []) as Pick<Lesson, "id" | "category" | "title" | "summary" | "images" | "files" | "created_at">[];
  const raw = await commentCounts(rows.map((r) => lessonTarget(r.id)));
  const counts = Object.fromEntries(rows.map((r) => [r.id, raw[lessonTarget(r.id)] ?? 0]));

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-2 px-1 pt-2">
        <div>
          <h1 className="font-serif text-2xl font-bold">{t.learn.title}</h1>
          <p className="text-sm text-muted">{t.learn.sub}</p>
        </div>
        {atLeast(profile, "officer") && (
          <Link href={`/community/learn/edit${cat ? `?c=${cat}` : ""}`} className="btn shrink-0 px-3 py-2">
            {t.learn.write}
          </Link>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 px-1">
        <Link
          href="/community/learn"
          className={`rounded-full border px-3 py-1 text-sm ${!cat ? "border-accent bg-accent text-white" : "border-line bg-white text-muted"}`}
        >
          {t.learn.all}
        </Link>
        {LESSON_CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/community/learn?c=${c}`}
            className={`rounded-full border px-3 py-1 text-sm ${cat === c ? "border-accent bg-accent text-white" : "border-line bg-white text-muted"}`}
          >
            {LESSON_ICONS[c]} {t.learn.cats[c]}
          </Link>
        ))}
      </div>
      <section className="card py-2">
        {rows.length ? <LessonList rows={rows} t={t} lang={lang} counts={counts} /> : <p className="py-6 text-center text-sm text-muted">{t.learn.empty}</p>}
      </section>
      <div className="px-1">
        <Link href="/community" className="text-sm text-muted">
          ← {t.community.title}
        </Link>
      </div>
    </div>
  );
}
