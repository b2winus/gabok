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
