import Link from "next/link";
import { notFound } from "next/navigation";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { atLeast } from "@/lib/types";
import { LESSON_ICONS, lessonTarget, splitRefs, type Lesson } from "@/lib/learn";
import { commentsFor } from "@/app/(main)/calendar/comment-actions";
import RichText from "@/components/Embeds";
import ImageGallery from "@/components/ImageGallery";
import BibleRef from "@/components/BibleRef";
import Comments from "@/components/Comments";
import PdfFiles from "@/components/PdfFiles";
import { formatDate } from "@/lib/format";

export default async function LessonPage({ params }: PageProps<"/community/learn/[id]">) {
  const { profile, userId } = await requireGrade("youth");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await createAdminClient().from("lessons").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const l = data as Lesson;
  const { t, lang } = await getT();
  const target = lessonTarget(l.id);
  const comments = (await commentsFor([target]))[target] ?? [];
  const refs = splitRefs(l.refs);

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between px-1">
        <Link href={`/community/learn?c=${l.category}`} className="text-sm text-muted">
          ← {t.learn.back}
        </Link>
        {atLeast(profile, "officer") && (
          <Link href={`/community/learn/edit?id=${l.id}`} className="text-sm text-accent">
            {t.learn.edit}
          </Link>
        )}
      </div>
      <article className="card md:p-8">
        <p className="text-xs text-gold">
          {LESSON_ICONS[l.category]} {t.learn.cats[l.category]} · {formatDate(l.created_at.slice(0, 10), lang, false)}
        </p>
        <h1 className="mt-1 font-serif text-2xl font-bold leading-snug">{l.title}</h1>
        {l.summary && <p className="mt-2 text-ink/70">{l.summary}</p>}
        {refs.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted">{t.learn.refs}</span>
            {refs.map((r) => (
              <BibleRef key={r} reference={r} className="rounded-full bg-accent-soft px-2.5 py-1 text-sm font-medium text-accent" />
            ))}
          </div>
        )}
        {l.files?.length > 0 && (
          <div className="mt-5">
            <PdfFiles files={l.files} />
          </div>
        )}
        {l.images?.length > 0 && (
          <div className="mt-5">
            <ImageGallery images={l.images} />
          </div>
        )}
        {l.body && (
          <div className="mt-5 whitespace-pre-wrap text-[15px] leading-8 md:text-base">
            <RichText text={l.body} />
          </div>
        )}
        <div className="mt-6 border-t border-line pt-2">
          <Comments target={target} items={comments} me={userId} isAdmin={atLeast(profile, "admin")} />
        </div>
      </article>
    </div>
  );
}
