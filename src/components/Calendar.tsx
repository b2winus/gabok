import Link from "next/link";
import { AnnouncementList } from "@/components/WeekView";
import { NEWS_CATEGORIES } from "@/lib/types";
import { addDays, eventsOn, weekday, type CalEvent } from "@/lib/calendar";
import type { Dict } from "@/lib/i18n";
import PendingMark from "@/components/PendingMark";
import Comments from "@/components/Comments";
import type { Comment } from "@/app/(main)/calendar/comment-actions";

/** 댓글 수 표시 */
const Talk = ({ n }: { n?: number }) => (n ? <span className="ml-1.5 shrink-0 text-xs text-muted">💬{n}</span> : null);


const color: Record<CalEvent["category"], string> = {
  worship: "bg-white text-accent ring-1 ring-inset ring-accent/40",
  youth: "bg-accent-soft text-accent",
  church: "bg-amber-100 text-amber-800",
  migrant: "bg-sky-100 text-sky-800",
  goel: "bg-rose-100 text-rose-800",
  birthday: "bg-pink-50 text-pink-700",
};
/** 정기 예배는 언어별 이름으로 */
const titleOf = (e: CalEvent, t: Dict, short = false) =>
  e.category === "birthday"
    ? short ? `🎂${e.title}` : t.cal.birthday(e.title)
    : e.service ? (short ? t.service.short[e.service] : t.service[e.service]) + (e.title && !short ? ` · ${e.title}` : "") : e.title;
const noteOf = (e: CalEvent, t: Dict) =>
  e.service === "sunday"
    ? t.service.sundayNote
    : e.service === "praise"
      ? t.service.praiseNote
      : e.service === "afternoon"
        ? e.time
        : e.service === "special"
          ? [t.service.specialNote, e.time].filter(Boolean).join(" · ")
          : t.service.gatheringNote;
const icon = (c: CalEvent["category"]) => (c === "worship" ? "✝" : c === "birthday" ? "🎂" : NEWS_CATEGORIES.find((x) => x.value === c)?.icon);


export function MonthGrid({
  from, to, month, today, events, t, counts = {},
}: { from: string; to: string; month: string; today: string; events: CalEvent[]; t: Dict; counts?: Record<string, number> }) {
  const WD = t.cal.weekdays;
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const agenda = events.filter((e) => e.category !== "worship" && (e.date.slice(0, 7) === month || e.end.slice(0, 7) === month));
  return (
    <>
    <div className="card overflow-hidden p-0">
      <div className="grid grid-cols-7 border-b border-line text-center text-xs text-muted">
        {WD.map((w, i) => (
          <div key={w} className={`py-2 ${i === 0 ? "text-red-500" : ""}`}>{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d) => {
          // 칸이 좁으니 공지를 먼저, 정기 예배는 뒤에
          const evs = eventsOn(events, d).sort((a, b) => Number(a.category === "worship") - Number(b.category === "worship"));
          const out = d.slice(0, 7) !== month;
          return (
            <Link
              key={d}
              href={`/calendar?view=day&date=${d}`}
              className={`relative min-h-20 md:min-h-28 border-b border-r border-line p-1 text-left hover:bg-paper ${out ? "bg-paper/50 text-muted/60" : ""}`}
            >
              <PendingMark />
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  d === today ? "bg-accent font-bold text-white" : weekday(d) === 0 ? "text-red-500" : ""
                }`}
              >
                {Number(d.slice(8))}
              </span>
              <div className="mt-0.5 space-y-0.5">
                {evs.slice(0, 3).map((e) => (
                  <div key={e.key} className={`overflow-hidden whitespace-nowrap rounded px-0.5 text-[10px] leading-4 tracking-tighter md:text-xs md:leading-5 md:tracking-normal ${color[e.category]}`}>
                    {titleOf(e, t, true)}
                  </div>
                ))}
                {evs.length > 3 && <div className="px-1 text-[10px] text-muted">+{evs.length - 3}</div>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
    {agenda.length > 0 && (
      <section className="card">
        <p className="label">{t.cal.agenda}</p>
        <ul className="mt-2 divide-y divide-line">
          {agenda.map((e) => (
            <li key={e.key}>
              <Link href={`/calendar?view=day&date=${e.date}`} className="flex items-center gap-3 py-2.5 hover:bg-paper">
                <span className="w-14 shrink-0 text-sm font-semibold text-accent">
                  {Number(e.date.slice(5, 7))}/{Number(e.date.slice(8))}
                  <span className="ml-0.5 text-xs font-normal text-muted">({WD[weekday(e.date)]})</span>
                </span>
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] ${color[e.category]}`}>{icon(e.category)}</span>
                <span className="min-w-0 flex-1 truncate text-[15px]">{titleOf(e, t)}</span>
                <Talk n={counts[e.key]} />
                <span className="shrink-0 text-xs text-muted">
                  {e.date !== e.end ? `~${Number(e.end.slice(5, 7))}/${Number(e.end.slice(8))}` : e.time}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )}
    </>
  );
}

export function WeekList({ from, today, events, t, counts = {} }: { from: string; today: string; events: CalEvent[]; t: Dict; counts?: Record<string, number> }) {
  const WD = t.cal.weekdays;
  return (
    <div className="space-y-2">
      {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => {
        const evs = eventsOn(events, d);
        return (
          <Link key={d} href={`/calendar?view=day&date=${d}`} className={`card relative flex gap-3 p-3 hover:border-accent/40 ${d === today ? "border-accent/50" : ""}`}>
            <PendingMark />
            <div className="w-12 shrink-0 text-center">
              <p className={`text-xs ${weekday(d) === 0 ? "text-red-500" : "text-muted"}`}>{WD[weekday(d)]}</p>
              <p className={`text-xl font-bold ${d === today ? "text-accent" : ""}`}>{Number(d.slice(8))}</p>
            </div>
            <div className="min-w-0 flex-1 space-y-1 py-0.5">
              {evs.map((e) => (
                <p key={e.key} className="truncate text-sm">
                  <span className={`mr-1.5 rounded px-1.5 py-0.5 text-[11px] ${color[e.category]}`}>
                    {icon(e.category)} {e.category === "birthday" ? "" : e.time || (e.date !== e.end ? t.cal.period : t.cal.allDay)}
                  </span>
                  {titleOf(e, t)}
                  <Talk n={counts[e.key]} />
                </p>
              ))}
              {!evs.length && <p className="text-sm text-muted/70">{t.cal.noEvents}</p>}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function DayDetail({
  day,
  events,
  t,
  canEdit = false,
  comments,
  me = "",
  isAdmin = false,
}: {
  day: string;
  events: CalEvent[];
  t: Dict;
  canEdit?: boolean;
  /** 일정 key → 댓글 (없으면 댓글 칸을 안 보여줌) */
  comments?: Record<string, Comment[]>;
  me?: string;
  isAdmin?: boolean;
}) {
  const talk = (e: CalEvent) => comments && <Comments target={e.key} items={comments[e.key] ?? []} me={me} isAdmin={isAdmin} />;
  const add = canEdit && (
    <Link href={`/calendar/event?date=${day}`} className="btn-ghost relative w-full border-dashed">
      + {t.cal.add}
      <PendingMark />
    </Link>
  );
  if (!events.length)
    return (
      <div className="space-y-3">
        <p className="card text-center text-sm text-muted">{t.cal.noEventsDay}</p>
        {add}
      </div>
    );
  return (
    <div className="space-y-3">
      {events.map((e) =>
        e.category === "birthday" ? (
          <section key={e.key} className="card bg-pink-50/40">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🎂</span>
              <p className="font-semibold">{t.cal.birthday(e.title)}</p>
            </div>
            {talk(e)}
          </section>
        ) : e.category === "worship" ? (
          <Worship key={e.key} e={e} t={t} />
        ) : (
          <section key={e.key} className="card">
            <p className="label flex items-center gap-1">
              <span className="flex-1">
              {icon(e.category)} {t.cats[e.category as keyof Dict["cats"]]}
              {e.time && ` · ${e.time}`}
              {e.date !== e.end && ` · ${Number(e.date.slice(5, 7))}/${Number(e.date.slice(8))}~${Number(e.end.slice(5, 7))}/${Number(e.end.slice(8))}`}
              </span>
              {canEdit && e.eventId && (
                <Link href={`/calendar/event?id=${e.eventId}`} className="normal-case text-accent underline underline-offset-2">
                  {t.cal.edit}
                </Link>
              )}
            </p>
            <AnnouncementList items={[e.announcement!]} open linkDates={false} t={t} />
            {talk(e)}
          </section>
        ),
      )}
      {add}
      <p className="text-center text-xs text-muted">{day}</p>
    </div>
  );
}

function Worship({ e, t }: { e: CalEvent; t: Dict }) {
  const body = (
    <>
      <p className="label">
        {e.service === "gathering" ? "🌱" : e.service === "praise" ? "🎶" : e.service === "afternoon" ? "🕑" : e.service === "special" ? "✨" : "⛪"} {noteOf(e, t)}
      </p>
      <p className="mt-1 font-semibold">{titleOf(e, t)}</p>
      {e.sermon && <p className="text-sm text-ink/70">{e.sermon}</p>}
      <p className="mt-1 text-xs text-accent">{e.weekId ? `${t.service.bulletin} ›` : <span className="text-muted">{t.service.noBulletin}</span>}</p>
    </>
  );
  return e.weekId ? (
    <Link href={`/weeks/${e.weekId}`} className="card block bg-accent-soft/50 hover:border-accent/40">{body}</Link>
  ) : (
    <section className="card bg-accent-soft/30">{body}</section>
  );
}
