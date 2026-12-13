import type { Announcement, NewsCategory, Week } from "@/lib/types";

/** YYYY-MM-DD 날짜 계산 (시간대 문제를 피하려고 UTC 자정 기준) */
export const toDate = (s: string) => new Date(s + "T00:00:00Z");
export const fmt = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => {
  const d = toDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
};
export const addMonths = (s: string, n: number) => {
  const d = toDate(s.slice(0, 7) + "-01");
  d.setUTCMonth(d.getUTCMonth() + n);
  return fmt(d);
};
export const weekday = (s: string) => toDate(s).getUTCDay(); // 0=일
export const startOfWeek = (s: string) => addDays(s, -weekday(s)); // 주일 시작
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const todayKST = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

export type CalEvent = {
  key: string;
  date: string;
  end: string;
  time: string;
  title: string;
  category: NewsCategory | "worship";
  weekId: string;
  announcement?: Announcement;
  sermon?: string;
};

/** 게시된 주보들에서 캘린더 일정 뽑기 (같은 공지가 여러 주에 반복되면 하나로) */
export function eventsFromWeeks(weeks: Week[]): CalEvent[] {
  const seen = new Map<string, CalEvent>();
  for (const w of weeks) {
    if (w.service_date) {
      const key = `worship|${w.service_date}`;
      if (!seen.has(key)) {
        const ref = w.sermon.passages[0]?.reference;
        seen.set(key, {
          key,
          date: w.service_date,
          end: w.service_date,
          time: "",
          title: "가복청년 예배",
          category: "worship",
          weekId: w.id,
          sermon: [w.sermon.title, ref].filter(Boolean).join(" · "),
        });
      }
    }
    for (const a of w.announcements) {
      if (!isDate(a.start_date)) continue;
      const end = isDate(a.end_date) && a.end_date >= a.start_date ? a.end_date : a.start_date;
      const key = `${a.title.replace(/\s/g, "")}|${a.start_date}`;
      if (seen.has(key)) continue; // 최신 주보가 먼저 오므로 최신 내용 유지
      seen.set(key, { key, date: a.start_date, end, time: a.time, title: a.title, category: a.category, weekId: w.id, announcement: a });
    }
  }
  return [...seen.values()].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/** 그날에 걸쳐 있는 일정 */
export const eventsOn = (events: CalEvent[], day: string) => events.filter((e) => e.date <= day && day <= e.end);
