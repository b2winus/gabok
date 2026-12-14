"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; icon: string; external?: boolean };

// 바깥 웹앱은 새 창으로
function L({
  it,
  className,
  children,
}: {
  it: Item;
  className: string;
  children: React.ReactNode;
}) {
  return it.external ? (
    <a
      href={it.href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  ) : (
    <Link href={it.href} className={className}>
      {children}
    </Link>
  );
}

export default function NavLinks({
  items,
  variant,
}: {
  items: Item[];
  variant: "top" | "bottom";
}) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href);

  // 태블릿·데스크톱: 헤더 안 가로 메뉴
  if (variant === "top") {
    return (
      <nav className="ml-4 hidden lg:block">
        <ul className="flex gap-1">
          {items.map((it) => (
            <li key={it.href}>
              <L
                it={it}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition xl:px-3.5 ${
                  active(it.href)
                    ? "bg-accent font-semibold text-white"
                    : "text-ink/70 hover:bg-white"
                }`}
              >
                <span
                  className={`hidden text-base leading-none xl:inline ${active(it.href) ? "" : "opacity-60 grayscale"}`}
                >
                  {it.icon}
                </span>
                {it.label}
              </L>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  // 폰: 하단 탭바
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto flex max-w-2xl">
        {items.map((it) => (
          <li key={it.href} className="flex-1">
            <L
              it={it}
              className={`flex h-full flex-col items-center gap-0.5 px-0.5 py-2 text-center text-[11px] leading-tight ${
                active(it.href) ? "font-semibold text-accent" : "text-muted"
              }`}
            >
              <span
                className={`text-lg leading-none ${active(it.href) ? "" : "opacity-60 grayscale"}`}
              >
                {it.icon}
              </span>
              {it.label}
            </L>
          </li>
        ))}
      </ul>
    </nav>
  );
}
