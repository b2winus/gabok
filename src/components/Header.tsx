import Link from "next/link";
import { atLeast, type Profile } from "@/lib/types";
import NavLinks from "./NavLinks";
import InboxBadge from "./InboxBadge";
import QuickMenu from "./QuickMenu";
import QuickIcon from "./QuickIcon";
import Fi from "./Fi";
import { cookies } from "next/headers";
import { menuKeys, pinnedItem, quickItems } from "@/lib/quick";
import ScrollTop from "./ScrollTop";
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
  const quick = quickItems(profile, t);
  const jar = await cookies();
  const pinned = pinnedItem(quick, jar.get("pin")?.value);
  const shown = menuKeys(jar.get("qm")?.value);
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
            <Fi name="comment-dots" size={16} />
            <InboxBadge initial={unread ?? 0} />
          </Link>
          {pinned && (
            <PinnedButton item={pinned} />
          )}
          <QuickMenu items={quick} shown={shown} label={q.title} pinLabel={q.pinSet} editLabel={q.edit} doneLabel={q.done} editHelp={q.editHelp} />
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

function PinnedButton({ item }: { item: { href: string; icon: string; label: string; external?: boolean; fi?: string } }) {
  const cls = "flex h-9 shrink-0 items-center gap-1 rounded-full border border-gold/40 bg-[#fbf4e6] px-2.5 text-xs font-semibold text-[#8a6223] hover:border-gold";
  const inner = (
    <>
      <QuickIcon item={item} size={18} />
      <span className="hidden sm:inline">{item.label}</span>
    </>
  );
  return item.external ? (
    <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} className={cls}>{inner}</a>
  ) : (
    <Link href={item.href} aria-label={item.label} className={cls}>{inner}</Link>
  );
}
