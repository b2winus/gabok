import Link from "next/link";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { atLeast, normalizeWeek, type CalendarEvent } from "@/lib/types";
import { addDays, addMonths, birthdaysIn, eventsFromTable, eventsFromWeeks, eventsOn, isDate, sortEvents, startOfWeek, todayKST } from "@/lib/calendar";
import PendingMark from "@/components/PendingMark";
import { DayDetail, MonthGrid, WeekList } from "@/components/Calendar";
import { getT } from "@/lib/i18n-server";
import { requireGrade } from "@/lib/auth";
import { LOCALE, type Lang } from "@/lib/i18n";
import { commentCounts, commentsFor } from "./comment-actions";

type View = "month" | "week" | "day";

const fmt = (lang: Lang) => (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(d + "T00:00:00Z").toLocaleDateString(LOCALE[lang], { timeZone: "UTC", ...opts });

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const { profile } = await requireGrade("youth");
  const canEdit = atLeast(profile, "officer");
  const sp = await searchParams;
  const { t, lang } = await getT();
  const label = fmt(lang);
  const view: View = sp.view === "week" || sp.view === "day" ? sp.view : "month";
  const today = todayKST();
  const date = isDate(sp.date) ? sp.date : today;

  // 보이는 범위
  let from: string, to: string;
  if (view === "month") {
    from = startOfWeek(date.slice(0, 7) + "-01");
    to = addDays(startOfWeek(addDays(addMonths(date, 1), -1)), 6);
  } else if (view === "week") {
    from = startOfWeek(date);
    to = addDays(from, 6);
  } else {
    from = to = date;
  }

  // 공지는 몇 달 전에 미리 올라올 수 있으므로 넉넉히 가져옴
  // 주보 공지와 직접 올린 일정을 함께 (동시에) 가져옴
  const supabase = await createClient();
  const [{ data }, { data: rows }, { data: people }] = await Promise.all([
    supabase
      .from("weeks")
      .select("*")
      .eq("status", "published")
      .gte("service_date", addDays(from, -180))
      .lte("service_date", addDays(to, 7))
      .order("service_date", { ascending: false }),
    createAdminClient()
      .from("events")
      .select("*")
      .lte("start_date", to)
      .or(`start_date.gte.${from},end_date.gte.${from}`),
    // 생일: 승인된 회원의 이름과 생년월일 (화면에는 월·일만)
    createAdminClient().from("profiles").select("id, name, birthdate").eq("approved", true).not("birthdate", "is", null),
  ]);
  const events = sortEvents([
    ...eventsFromWeeks((data ?? []).map(normalizeWeek), from, to),
    ...eventsFromTable((rows ?? []) as CalendarEvent[]),
    ...birthdaysIn((people ?? []) as { id: string; name: string; birthdate: string | null }[], from, to),
  ]);

  // 댓글: 생일·행사·공지 (정기 예배 제외)
  const talkKeys = (view === "day" ? eventsOn(events, date) : events).filter((e) => e.category !== "worship").map((e) => e.key);
  const [comments, counts] = await Promise.all([
    view === "day" ? commentsFor(talkKeys) : Promise.resolve(undefined),
    view === "day" ? Promise.resolve({}) : commentCounts(talkKeys),
  ]);

  const prev = view === "month" ? addMonths(date, -1) : addDays(date, view === "week" ? -7 : -1);
  const next = view === "month" ? addMonths(date, 1) : addDays(date, view === "week" ? 7 : 1);
  const href = (v: View, d: string) => `/calendar?view=${v}&date=${d}`;
  const title =
    view === "month"
      ? label(date, { year: "numeric", month: "long" })
      : view === "week"
        ? `${label(from, { month: "long", day: "numeric" })} – ${label(to, { month: "long", day: "numeric" })}`
        : label(date, { year: "numeric", month: "long", day: "numeric", weekday: "long" });

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <div className="grid grid-cols-3 rounded-xl bg-white p-1 text-sm">
          {(["month", "week", "day"] as const).map((v) => (
            <Link key={v} href={href(v, date)} className={`relative rounded-lg px-3 py-1.5 text-center ${view === v ? "bg-accent text-white" : "text-muted"}`}>
              {t.cal.views[v]}
              <PendingMark />
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {canEdit && (
            <Link href={`/calendar/event?date=${view === "month" && date === today ? today : date}`} className="btn relative py-1.5">
              + {t.cal.add}
              <PendingMark />
            </Link>
          )}
          <Link href={href(view, today)} className="btn-ghost relative py-1.5">
            {t.cal.today}
            <PendingMark />
          </Link>
        </div>
      </div>

      <div className="flex items-center justify-between px-1">
        <Link href={href(view, prev)} className="relative rounded-lg px-3 py-1 text-xl text-muted hover:bg-white">‹<PendingMark /></Link>
        <h1 className="font-serif text-xl font-bold">{title}</h1>
        <Link href={href(view, next)} className="relative rounded-lg px-3 py-1 text-xl text-muted hover:bg-white">›<PendingMark /></Link>
      </div>

      {view === "month" && <MonthGrid from={from} to={to} month={date.slice(0, 7)} today={today} events={events} t={t} counts={counts} />}
      {view === "week" && <WeekList from={from} today={today} events={events} t={t} counts={counts} />}
      {view === "day" && <DayDetail
          day={date}
          events={eventsOn(events, date)}
          t={t}
          canEdit={canEdit}
          comments={comments}
          me={profile.id}
          isAdmin={atLeast(profile, "admin")}
        />}
    </div>
  );
}

