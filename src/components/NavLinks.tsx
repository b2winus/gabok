"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** icon: public/icons/nav/<icon>.png */
type Item = { href: string; label: string; icon: string; external?: boolean };

function Icon({ name, size, dim }: { name: string; size: number; dim: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/icons/nav/${name}.png`}
      alt=""
      aria-hidden
      width={size}
      height={size}
      className={`shrink-0 transition ${dim ? "opacity-80" : "scale-110 drop-shadow-sm"}`}
    />
  );
}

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
    // 지난 주보(/weeks)는 첫 화면에서 들어가므로 홈 탭으로 표시
    href === "/" ? path === "/" || path.startsWith("/weeks") : path.startsWith(href);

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
                <span className="hidden xl:inline-flex">
                  <Icon name={it.icon} size={20} dim={!active(it.href)} />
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
              <Icon name={it.icon} size={26} dim={!active(it.href)} />
              {it.label}
            </L>
          </li>
        ))}
      </ul>
    </nav>
  );
}
