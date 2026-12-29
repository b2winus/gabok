import Fi from "@/components/Fi";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";

export type WeekRow = {
  id: string;
  service_date: string | null;
  service_type: string | null;
  title: string | null;
  sermon: { title?: string; passages?: { reference?: string }[] } | null;
  praise: { kind?: string } | null;
};

export const WEEK_ROW_COLUMNS = "id, service_date, service_type, title, sermon, praise";

/** 주보 목록 한 칸 (지난 주보 페이지와 첫 화면 아래에서 같이 씀) */
export default function WeekListItem({ w, t, lang }: { w: WeekRow; t: Dict; lang: Lang }) {
  return (
    <Link href={`/weeks/${w.id}`} className="card block p-4 hover:border-accent/40">
      <p className="flex items-center gap-2 text-xs text-muted">
        {formatDate(w.service_date, lang)}
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] ${
            w.service_type === "special"
              ? "bg-rose-50 text-rose-700"
              : w.service_type === "gathering"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-accent-soft text-accent"
          }`}
        >
          <Fi name={w.service_type === "special" ? "sparkles" : w.service_type === "gathering" ? "seedling" : "church"} size={11} className="mr-1 align-[-0.1em]" />
          {w.service_type === "special" ? t.service.short.special : w.service_type === "gathering" ? t.service.short.gathering : t.service.short.sunday}
        </span>
        {w.praise && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700">
            <Fi name={w.praise.kind === "afternoon" ? "clock" : "music-alt"} size={11} className="mr-1 align-[-0.1em]" />
            {w.praise.kind === "afternoon" ? t.service.short.afternoon : t.service.short.praise}
          </span>
        )}
      </p>
      <p className="mt-0.5 font-semibold">{w.title || t.week.defaultTitle}</p>
      {w.sermon?.title && (
        <p className="mt-0.5 text-sm text-ink/70">
          {w.sermon.title}
          {w.sermon.passages?.[0]?.reference ? ` · ${w.sermon.passages[0].reference}` : ""}
        </p>
      )}
    </Link>
  );
}
