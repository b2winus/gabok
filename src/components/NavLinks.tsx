"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; icon: string };

export default function NavLinks({ items, variant }: { items: Item[]; variant: "top" | "bottom" }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  // 태블릿·데스크톱: 헤더 안 가로 메뉴
  if (variant === "top") {
    return (
      <nav className="ml-3 hidden md:block lg:ml-6">
        <ul className="flex gap-1">
          {items.map((it) => (
            <li key={it.href}>
              <Link
                href={it.href}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition lg:px-3.5 ${
                  active(it.href) ? "bg-accent font-semibold text-white" : "text-ink/70 hover:bg-white"
                }`}
              >
                <span className={`text-base leading-none ${active(it.href) ? "" : "opacity-60 grayscale"}`}>{it.icon}</span>
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  // 폰: 하단 탭바
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto flex max-w-2xl">
        {items.map((it) => (
          <li key={it.href} className="flex-1">
            <Link
              href={it.href}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${
                active(it.href) ? "font-semibold text-accent" : "text-muted"
              }`}
            >
              <span className={`text-lg leading-none ${active(it.href) ? "" : "opacity-60 grayscale"}`}>{it.icon}</span>
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
