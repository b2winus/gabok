import { LOCALE, type Lang } from "./i18n";

export function formatDate(d: string | null, lang: Lang = "ko", withWeekday = true) {
  if (!d) return "";
  const date = new Date(d + "T00:00:00+09:00");
  return date.toLocaleDateString(LOCALE[lang], {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(withWeekday ? { weekday: "short" } : {}),
  });
}

/** "19:30" → 언어별 시각 (예: 오후 7:30). 모양이 맞지 않으면 빈 문자열 */
export function formatTime(hhmm: string, lang: Lang = "ko") {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return "";
  const d = new Date(Date.UTC(2000, 0, 1, Number(m[1]), Number(m[2])));
  return d.toLocaleTimeString(LOCALE[lang], { timeZone: "UTC", hour: "numeric", minute: "2-digit" });
}
