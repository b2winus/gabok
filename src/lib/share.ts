import type { Announcement, Week } from "@/lib/types";

const BRAND = "보성교회 가복청년";
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/** 공지 하나를 메신저로 보낼 글로 */
export function announcementText(a: Announcement): string {
  const lines = [`📢 ${a.title}`];
  if (a.summary) lines.push(a.summary);
  if (a.when) lines.push(`🗓 ${a.when}`);
  else if (a.start_date) lines.push(`🗓 ${Number(a.start_date.slice(5, 7))}/${Number(a.start_date.slice(8))}${a.time ? ` ${a.time}` : ""}`);
  if (a.place || a.address) lines.push(`📍 ${[a.place, a.address].filter(Boolean).join(" · ")}`);
  if (a.contact) lines.push(`☎ ${a.contact}`);
  if (a.body && a.body !== a.summary) lines.push("", cut(a.body.trim(), 300));
  lines.push("", `— ${BRAND}`);
  return lines.join("\n");
}

/** 주보 전체를 메신저로 보낼 글로 (말씀 + 공지 제목들) */
export function weekText(w: Week, dateLabel: string, serviceLabel: string): string {
  const lines = [`⛪ ${BRAND} ${dateLabel} ${serviceLabel}`.trim()];
  if (w.title) lines.push(w.title);
  const s = w.sermon;
  if (s.title || s.passages.length) {
    lines.push("");
    if (s.title) lines.push(`📖 ${s.title}${s.preacher ? ` (${s.preacher})` : ""}`);
    if (s.passages.length) lines.push(`   ${s.passages.map((p) => p.reference).join(", ")}`);
  }
  if (w.announcements.length) {
    lines.push("", "📢 광고");
    for (const a of w.announcements.slice(0, 8)) lines.push(`• ${a.title}`);
    if (w.announcements.length > 8) lines.push(`외 ${w.announcements.length - 8}건`);
  }
  return lines.join("\n");
}
