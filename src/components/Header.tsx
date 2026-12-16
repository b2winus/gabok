import Link from "next/link";
import { atLeast, type Profile } from "@/lib/types";
import NavLinks from "./NavLinks";
import InboxBadge from "./InboxBadge";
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
            className="relative ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink/70 hover:border-accent/40"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M22 12h-6l-2 3h-4l-2-3H2" />
              <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
            </svg>
            <InboxBadge initial={unread ?? 0} />
          </Link>
          <Link
            href="/me"
            aria-label={n.me}
            className="flex max-w-[40%] shrink-0 items-center gap-1.5 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-xs text-ink/80 hover:border-accent/40"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft font-serif text-[11px] font-bold text-accent">
              {(profile.nickname || profile.name || "?").slice(0, 1)}
            </span>
            <span className="truncate">{profile.nickname || profile.name || n.me}</span>
          </Link>
        </div>
      </header>
      <NavLinks items={items} variant="bottom" />
    </>
  );
}
