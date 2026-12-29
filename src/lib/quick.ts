import { atLeast, type Profile } from "@/lib/types";
import type { Dict } from "@/lib/i18n";
import { FINANCE_FORM } from "@/lib/links";

export type QuickItem = { key: string; href: string; icon: string; label: string; external?: boolean; img?: string };

// 그림 아이콘이 있는 항목 (public/icons/quick/<key>.svg)
const IMG = new Set(["finance", "calendar", "messages", "community", "square", "learn", "news", "weeks", "post", "admin", "font", "install", "me"]);

/** 바로가기 메뉴 항목 (등급에 따라) */
export function quickItems(profile: Pick<Profile, "role" | "grade">, t: Dict): QuickItem[] {
  const q = t.quick;
  const n = t.nav;
  const list: QuickItem[] = [
    { key: "finance", href: FINANCE_FORM, icon: "🧾", label: q.finance, external: true },
    ...(atLeast(profile, "youth") ? [{ key: "calendar", href: "/calendar", icon: "📅", label: n.calendar }] : []),
    { key: "messages", href: "/inbox", icon: "💬", label: q.messages },
    ...(atLeast(profile, "youth") ? [{ key: "community", href: "/community", icon: "🙏", label: q.community }] : []),
    ...(atLeast(profile, "youth") ? [{ key: "square", href: "/community/square", icon: "🗣️", label: t.quick.square }] : []),
    ...(atLeast(profile, "youth") ? [{ key: "learn", href: "/community/learn", icon: "📚", label: t.quick.learn }] : []),
    { key: "news", href: "/news", icon: "📣", label: n.news },
    { key: "weeks", href: "/weeks", icon: "📖", label: q.weeks },
    ...(atLeast(profile, "officer") ? [{ key: "post", href: "/calendar/event", icon: "✏️", label: q.post }] : []),
    ...(atLeast(profile, "admin") ? [{ key: "admin", href: "/admin", icon: "⚙️", label: n.admin }] : []),
    { key: "font", href: "/me#font", icon: "🔠", label: q.font },
    { key: "install", href: "/install", icon: "📲", label: q.install },
    { key: "me", href: "/me", icon: "👤", label: n.me },
  ];
  return list.map((i) => (IMG.has(i.key) ? { ...i, img: `/icons/quick/${i.key}.svg` } : i));
}

/** 머리글에 꺼내 둘 버튼 (쿠키 pin). 기본은 재정청구, none이면 없음 */
export function pinnedItem(items: QuickItem[], pin?: string) {
  if (pin === "none") return null;
  return items.find((i) => i.key === pin) ?? items.find((i) => i.key === "finance") ?? null;
}

/** 바로가기 메뉴 기본 항목 (쿠키 qm이 없을 때) */
export const DEFAULT_MENU = ["finance", "calendar", "messages", "community", "weeks", "post", "font", "install", "me"];
export function menuKeys(raw?: string) {
  const keys = (raw ? decodeURIComponent(raw) : "").split(",").filter(Boolean);
  return keys.length ? keys : DEFAULT_MENU;
}
