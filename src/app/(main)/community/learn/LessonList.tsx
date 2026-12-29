import Fi from "@/components/Fi";
import Link from "next/link";
import { LESSON_ICONS, type Lesson } from "@/lib/learn";
import type { Dict, Lang } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

type Row = Pick<Lesson, "id" | "category" | "title" | "summary" | "images" | "files" | "created_at">;
export const LESSON_ROW = "id, category, title, summary, images, files, created_at";

/** 배움터 글 목록 (배움터 화면과 공동체 화면에서 같이 씀) */
export default function LessonList({ rows, t, lang, counts = {} }: { rows: Row[]; t: Dict; lang: Lang; counts?: Record<string, number> }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((l) => (
        <li key={l.id}>
          <Link href={`/community/learn/${l.id}`} className="flex items-start gap-3 py-3 hover:opacity-80">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-lg">{LESSON_ICONS[l.category] ?? "📖"}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-gold">
                {t.learn.cats[l.category] ?? l.category} · {formatDate(l.created_at.slice(0, 10), lang, false)}
              </p>
              <p className="font-semibold leading-snug">
                {l.title}
                {l.files?.length > 0 && <span className="ml-1 text-xs font-normal text-muted">📄</span>}
                {l.images?.length > 0 && <span className="ml-1 text-xs font-normal text-muted">📷</span>}
                {counts[l.id] > 0 && <span className="ml-1 text-xs font-normal text-muted"><Fi name="comment-dots" size={14} className="mr-1 align-[-0.15em]" />{counts[l.id]}</span>}
              </p>
              {l.summary && <p className="mt-0.5 line-clamp-2 text-sm text-ink/70">{l.summary}</p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
