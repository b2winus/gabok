import Link from "next/link";
import { atLeast, type Profile } from "@/lib/types";
import NavLinks from "./NavLinks";
import InboxBadge from "./InboxBadge";
import QuickMenu, { type QuickItem } from "./QuickMenu";
import ScrollTop from "./ScrollTop";
import { FINANCE_FORM } from "@/lib/links";
import { getT } from "@/lib/i18n-server";
import { createAdminClient } from "@/lib/supabase/server";

// 함께 쓰는 다른 웹앱: 지나가신 자리
const WALKED_BEFORE = "https://walkedbefore.vercel.app/";

export default async function Header({ profile, userId }: { profile: Profile; userId: string }) {
  const [{ t }, { count: unread }] = await Promise.all([
    getT(),
    // 받은 소식함 안 읽은 수 (표가 아직 없으면 0)
    createAdminClient().from("shares").select("id", { count: "exact", head: true }).eq("to_id", userId).is("read_at", null),
  ]);
  const n = t.nav;
  const items = [
    { href: "/", label: n.home, icon: "home" },
    { href: "/news", label: n.news, icon: "news" },
    // 새가족은 이번 주·소식만 (지난 주보는 첫 화면 아래에서)
    ...(atLeast(profile, "youth") ? [{ href: "/calendar", label: n.calendar, icon: "calendar" }] : []),
    ...(atLeast(profile, "youth") ? [{ href: "/community", label: n.community, icon: "community" }] : []),
    { href: WALKED_BEFORE, label: n.walked, icon: "walked", external: true },
    ...(atLeast(profile, "admin") ? [{ href: "/admin", label: n.admin, icon: "admin" }] : []),
  ];
  const q = t.quick;
  const quick: QuickItem[] = [
    { href: FINANCE_FORM, icon: "🧾", label: q.finance, external: true },
    ...(atLeast(profile, "youth") ? [{ href: "/calendar", icon: "📅", label: n.calendar }] : []),
    { href: "/inbox", icon: "💬", label: q.messages },
    ...(atLeast(profile, "youth") ? [{ href: "/community", icon: "🙏", label: q.community }] : []),
    { href: "/weeks", icon: "📖", label: q.weeks },
    ...(atLeast(profile, "officer") ? [{ href: "/calendar/event", icon: "✏️", label: q.post }] : []),
    { href: "/me#font", icon: "🔠", label: q.font },
    { href: "/install", icon: "📲", label: q.install },
    { href: "/me", icon: "👤", label: n.me },
  ];
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3 md:max-w-5xl md:px-8">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="whitespace-nowrap font-serif text-lg font-bold text-accent md:text-xl">{t.appName}</span>
            <span className="whitespace-nowrap text-xs text-muted lg:hidden xl:inline">{t.church}</span>
          </Link>
          <NavLinks items={items} variant="top" />
          <Link
            href="/inbox"
            aria-label={t.inbox.title}
            className="relative ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink/70 hover:border-accent/40"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            <InboxBadge initial={unread ?? 0} />
          </Link>
          <a
            href={FINANCE_FORM}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={q.finance}
            className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-gold/40 bg-[#fbf4e6] px-2.5 text-xs font-semibold text-[#8a6223] hover:border-gold"
          >
            <span aria-hidden>🧾</span>
            <span className="hidden sm:inline">{q.finance}</span>
          </a>
          <QuickMenu items={quick} label={q.title} />
          <Link
            href="/me"
            aria-label={n.me}
            className="flex max-w-[40%] shrink-0 items-center gap-1.5 rounded-full border border-line bg-white p-1 sm:pr-3 text-xs text-ink/80 hover:border-accent/40"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft font-serif text-[11px] font-bold text-accent">
              {(profile.nickname || profile.name || "?").slice(0, 1)}
            </span>
            <span className="hidden truncate sm:inline">{profile.nickname || profile.name || n.me}</span>
          </Link>
        </div>
      </header>
      <NavLinks items={items} variant="bottom" />
      <ScrollTop label={q.top} />
    </>
  );
}
