import Link from "next/link";
import { atLeast, type Profile } from "@/lib/types";
import NavLinks from "./NavLinks";
import { getT } from "@/lib/i18n-server";

// 함께 쓰는 다른 웹앱: 지나가신 자리
const WALKED_BEFORE = "https://walkedbefore.vercel.app/";

export default async function Header({ profile }: { profile: Profile }) {
  const { t } = await getT();
  const n = t.nav;
  const items = [
    { href: "/", label: n.home, icon: "home" },
    { href: "/news", label: n.news, icon: "news" },
    // 새가족은 이번 주·소식·주보만
    ...(atLeast(profile, "youth") ? [{ href: "/calendar", label: n.calendar, icon: "calendar" }] : []),
    { href: "/weeks", label: n.weeks, icon: "weeks" },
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
            href="/me"
            aria-label={n.me}
            className="ml-auto flex max-w-[40%] shrink-0 items-center gap-1.5 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-xs text-ink/80 hover:border-accent/40"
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
