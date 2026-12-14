import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { normalizeWeek } from "@/lib/types";
import { addDays, addMonths, eventsFromWeeks, eventsOn, isDate, startOfWeek, todayKST } from "@/lib/calendar";
import { DayDetail, MonthGrid, WeekList } from "@/components/Calendar";
import { getT } from "@/lib/i18n-server";
import { requireGrade } from "@/lib/auth";
import { LOCALE, type Lang } from "@/lib/i18n";

type View = "month" | "week" | "day";

const fmt = (lang: Lang) => (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(d + "T00:00:00Z").toLocaleDateString(LOCALE[lang], { timeZone: "UTC", ...opts });

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  await requireGrade("youth");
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
  const supabase = await createClient();
  const { data } = await supabase
    .from("weeks")
    .select("*")
    .eq("status", "published")
    .gte("service_date", addDays(from, -180))
    .lte("service_date", addDays(to, 7))
    .order("service_date", { ascending: false });
  const events = eventsFromWeeks((data ?? []).map(normalizeWeek)).filter((e) => e.end >= from && e.date <= to);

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
            <Link key={v} href={href(v, date)} className={`rounded-lg px-3 py-1.5 text-center ${view === v ? "bg-accent text-white" : "text-muted"}`}>
              {t.cal.views[v]}
            </Link>
          ))}
        </div>
        <Link href={href(view, today)} className="btn-ghost py-1.5">{t.cal.today}</Link>
      </div>

      <div className="flex items-center justify-between px-1">
        <Link href={href(view, prev)} className="rounded-lg px-3 py-1 text-xl text-muted hover:bg-white">‹</Link>
        <h1 className="font-serif text-xl font-bold">{title}</h1>
        <Link href={href(view, next)} className="rounded-lg px-3 py-1 text-xl text-muted hover:bg-white">›</Link>
      </div>

      {view === "month" && <MonthGrid from={from} to={to} month={date.slice(0, 7)} today={today} events={events} t={t} />}
      {view === "week" && <WeekList from={from} today={today} events={events} t={t} />}
      {view === "day" && <DayDetail day={date} events={eventsOn(events, date)} t={t} />}
    </div>
  );
}

