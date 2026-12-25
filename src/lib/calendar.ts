import { isPraiseSunday, PRAISE_TIME, SERVICE_TYPES, type Announcement, type CalendarEvent, type NewsCategory, type Week } from "@/lib/types";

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
  category: NewsCategory | "worship" | "birthday";
  /** 연결된 주보 (없으면 "") */
  weekId: string;
  /** 정기 예배: 제목은 화면에서 언어별로 */
  service?: "sunday" | "gathering" | "praise" | "afternoon" | "special";
  announcement?: Announcement;
  sermon?: string;
  /** 캘린더에서 직접 올린 일정이면 그 id */
  eventId?: string;
};

/** 직접 올린 공지·일정 → 공지 모양 */
export function postToAnnouncement(r: CalendarEvent, when = ""): Announcement {
  const start = r.start_date ?? "";
  const end = start && r.end_date && r.end_date > start ? r.end_date : "";
  return {
    category: r.category, title: r.title, summary: r.summary ?? "", body: r.body, when, start_date: start,
    end_date: end, time: r.time, place: r.place, address: r.address, contact: r.contact ?? "", tags: r.tags ?? [],
    images: r.images ?? [],
  };
}

/** 직접 올린 일정 → 캘린더 일정 (날짜 있는 것만) */
export function eventsFromTable(rows: CalendarEvent[]): CalEvent[] {
  return rows
    .filter((r) => isDate(r.start_date))
    .map((r) => {
      const date = r.start_date!;
      const end = r.end_date && r.end_date >= date ? r.end_date : date;
      return { key: `event|${r.id}`, date, end, time: r.time, title: r.title, category: r.category, weekId: "", eventId: r.id, announcement: postToAnnouncement(r) };
    });
}

/** 회원 생일 (연도는 보이지 않게 월·일만 씀). 2월 29일생은 평년엔 2월 28일 */
export function birthdaysIn(people: { id: string; name: string; birthdate: string | null }[], from: string, to: string): CalEvent[] {
  const out: CalEvent[] = [];
  const years = [...new Set([from.slice(0, 4), to.slice(0, 4)])];
  for (const p of people) {
    if (!p.name || !isDate(p.birthdate)) continue;
    const md = p.birthdate.slice(5);
    for (const y of years) {
      const leap = Number(y) % 4 === 0 && (Number(y) % 100 !== 0 || Number(y) % 400 === 0);
      const d = `${y}-${md === "02-29" && !leap ? "02-28" : md}`;
      if (d >= from && d <= to) out.push({ key: `birthday|${p.id}|${y}`, date: d, end: d, time: "", title: p.name, category: "birthday", weekId: "" });
    }
  }
  return out;
}

/** 정렬 (날짜 → 시각, 시각 없는 일정은 뒤로) */
export const sortEvents = (evs: CalEvent[]) =>
  evs.sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));

/**
 * 캘린더 일정: 범위 안의 모든 주일에 정기 예배(11시 주일예배, 1시 20분 전체모임 —
 * 홀수달 넷째 주일은 청년찬양예배)를 넣고, 게시된 주보들의 공지 일정을 더함
 * (같은 공지가 여러 주에 반복되면 하나로)
 */
export function eventsFromWeeks(weeks: Week[], from: string, to: string): CalEvent[] {
  const seen = new Map<string, CalEvent>();
  // 날짜+종류별 주보 (최신 주보가 먼저 옴)
  const byDate = new Map<string, Week>();
  for (const w of weeks) {
    if (w.service_date && !byDate.has(`${w.service_date}|${w.service_type}`)) byDate.set(`${w.service_date}|${w.service_type}`, w);
  }
  const sermonOf = (w?: Week) => (w ? [w.sermon.title, w.sermon.passages[0]?.reference].filter(Boolean).join(" · ") : "");
  for (let d = addDays(from, (7 - weekday(from)) % 7); d <= to; d = addDays(d, 7)) {
    const sunday = byDate.get(`${d}|sunday`);
    const gathering = byDate.get(`${d}|gathering`);
    seen.set(`sunday|${d}`, {
      key: `sunday|${d}`, date: d, end: d, time: SERVICE_TYPES[0].time, title: "", category: "worship",
      service: "sunday", weekId: sunday?.id ?? "", sermon: sermonOf(sunday),
    });
    // 오후예배(청년찬양예배 포함) 내용은 보통 주일예배 주보에 함께 실림
    const pm = sunday?.praise && (sunday.praise.date === d || !sunday.praise.date) ? sunday.praise : null;
    if (pm?.kind === "afternoon") {
      seen.set(`afternoon|${d}`, {
        key: `afternoon|${d}`, date: d, end: d, time: pm.time, title: pm.title, category: "worship",
        service: "afternoon", weekId: sunday?.id ?? "",
        sermon: [pm.preacher, pm.passages[0]?.reference].filter(Boolean).join(" · "),
      });
    }
    const praise = pm?.kind === "praise" ? pm : null;
    if (praise || isPraiseSunday(d)) {
      seen.set(`praise|${d}`, {
        key: `praise|${d}`, date: d, end: d, time: PRAISE_TIME, title: praise?.title ?? "", category: "worship",
        service: "praise", weekId: sunday?.id ?? "",
        sermon: praise ? [praise.preacher, praise.passages[0]?.reference].filter(Boolean).join(" · ") : "",
      });
    } else {
      seen.set(`gathering|${d}`, {
        key: `gathering|${d}`, date: d, end: d, time: SERVICE_TYPES[1].time, title: "", category: "worship",
        service: "gathering", weekId: gathering?.id ?? "", sermon: sermonOf(gathering),
      });
    }
  }
  for (const w of weeks) {
    // 특별예배(주중 성탄절 예배 등)와 주일이 아닌 날로 올라온 주보도 그날에 보이게
    if (w.service_date && (w.service_type === "special" || weekday(w.service_date) !== 0) && !seen.has(`${w.service_type}|${w.service_date}`)) {
      const key = `${w.service_type}|${w.service_date}`;
      const time = w.service_type === "special" ? w.service_time : "";
      seen.set(key, { key, date: w.service_date, end: w.service_date, time, title: w.title, category: "worship", service: w.service_type, weekId: w.id, sermon: sermonOf(w) });
    }
    // 청년찬양예배가 다른 날짜로 잡힌 경우
    if (w.praise && isDate(w.praise.date) && !seen.has(`praise|${w.praise.date}`) && weekday(w.praise.date) !== 0) {
      const key = `${w.praise.kind}|${w.praise.date}`;
      seen.set(key, { key, date: w.praise.date, end: w.praise.date, time: w.praise.time || (w.praise.kind === "praise" ? PRAISE_TIME : ""), title: w.praise.title, category: "worship", service: w.praise.kind, weekId: w.id, sermon: w.praise.preacher });
    }
    for (const a of w.announcements) {
      if (!isDate(a.start_date)) continue;
      const end = isDate(a.end_date) && a.end_date >= a.start_date ? a.end_date : a.start_date;
      const key = `${a.title.replace(/\s/g, "")}|${a.start_date}`;
      if (seen.has(key)) continue; // 최신 주보가 먼저 오므로 최신 내용 유지
      seen.set(key, { key, date: a.start_date, end, time: a.time, title: a.title, category: a.category, weekId: w.id, announcement: a });
    }
  }
  return [...seen.values()]
    .filter((e) => e.end >= from && e.date <= to)
    .sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));
}

/** 그날에 걸쳐 있는 일정 */
export const eventsOn = (events: CalEvent[], day: string) => events.filter((e) => e.date <= day && day <= e.end);
