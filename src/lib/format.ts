export function formatDate(d: string | null, withWeekday = true) {
  if (!d) return "";
  const date = new Date(d + "T00:00:00+09:00");
  return date.toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(withWeekday ? { weekday: "short" } : {}),
  });
}
