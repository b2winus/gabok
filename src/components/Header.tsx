import Link from "next/link";
import type { Profile } from "@/lib/types";
import NavLinks from "./NavLinks";

export default function Header({ profile }: { profile: Profile }) {
  const items = [
    { href: "/", label: "이번 주", icon: "✝" },
    { href: "/news", label: "소식", icon: "📣" },
    { href: "/calendar", label: "캘린더", icon: "📅" },
    { href: "/weeks", label: "주보", icon: "🗂" },
    ...(profile.role === "admin" ? [{ href: "/admin", label: "관리", icon: "⚙" }] : []),
    { href: "/me", label: "내 정보", icon: "👤" },
  ];
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3 md:max-w-5xl md:px-8">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="font-serif text-lg font-bold text-accent md:text-xl">가복청년</span>
            <span className="text-xs text-muted">보성교회</span>
          </Link>
          <NavLinks items={items} variant="top" />
          <span className="ml-auto truncate text-xs text-muted md:hidden lg:inline">{profile.nickname || profile.name}</span>
        </div>
      </header>
      <NavLinks items={items} variant="bottom" />
    </>
  );
}
