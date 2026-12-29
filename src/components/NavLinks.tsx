"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Fi from "./Fi";

/** icon: 아이콘 키 (FI 표 참고) */
type Item = { href: string; label: string; icon: string; external?: boolean };

const FI: Record<string, string> = { home: "home", news: "megaphone", calendar: "calendar", community: "users-alt", walked: "shoe-prints", admin: "settings" };

function Icon({ name, size, dim }: { name: string; size: number; dim: boolean }) {
  return <Fi name={FI[name] ?? name} size={size - 2} className={`transition ${dim ? "text-ink/55" : "scale-110 text-accent"}`} />;
}

// 바깥 웹앱은 새 창으로
function L({
  it,
  className,
  children,
  onClick,
}: {
  it: Item;
  className: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return it.external ? (
    <a
      href={it.href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={onClick}
    >
      {children}
    </a>
  ) : (
    <Link href={it.href} className={className} onClick={onClick}>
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
  // 누른 탭: 페이지가 뜨기 전에 바로 아이콘이 움직이도록 (globals.css의 gabok-pop-<아이콘>) (n을 바꿔 매번 다시 재생)
  const [tap, setTap] = useState<{ href: string; n: number } | null>(null);
  const active = (href: string) =>
    // 지난 주보(/weeks)는 첫 화면에서 들어가므로 홈 탭으로 표시
    href === "/" ? path === "/" || path.startsWith("/weeks") : path.startsWith(href);
  // 다른 링크로 들어와 선택된 탭이 바뀌어도 그 아이콘이 한 번 움직이게 (처음 열 때는 가만히)
  const activeHref = items.find((it) => !it.external && active(it.href))?.href;
  const [prevActive, setPrevActive] = useState(activeHref);
  if (prevActive !== activeHref) {
    setPrevActive(activeHref);
    if (activeHref && tap?.href !== activeHref) setTap({ href: activeHref, n: (tap?.n ?? 0) + 1 });
  }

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

  // 폰: 하단 탭바. 홈 막대가 있는 아이폰(웹앱)에서는 아래 여백을 홈 막대 높이보다 조금 덜 두고,
  // 양 끝 탭을 살짝 안쪽으로 모아 둥근 모서리에 이름이 걸리지 않게
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 pb-[max(calc(env(safe-area-inset-bottom)-18px),4px)] pl-[max(env(safe-area-inset-left),calc(env(safe-area-inset-bottom)/2.5))] pr-[max(env(safe-area-inset-right),calc(env(safe-area-inset-bottom)/2.5))] backdrop-blur lg:hidden">
      <ul className="mx-auto flex max-w-2xl">
        {items.map((it) => (
          <li key={it.href} className="flex-1">
            <L
              it={it}
              onClick={() => setTap((t) => ({ href: it.href, n: (t?.n ?? 0) + 1 }))}
              className={`relative flex h-full flex-col items-center gap-0.5 px-0.5 py-2 text-center text-[11px] leading-tight transition-transform active:scale-90 ${
                active(it.href) ? "font-semibold text-accent" : "text-muted"
              }`}
            >
              {/* 선택된 탭 위의 작은 막대 */}
              <span
                aria-hidden
                className={`absolute top-0 h-0.5 rounded-full bg-accent transition-all duration-300 ${
                  active(it.href) ? "w-6 opacity-100" : "w-0 opacity-0"
                }`}
              />
              <span
                key={tap?.href === it.href ? tap.n : 0}
                className={tap?.href === it.href ? `gabok-pop gabok-pop-${it.icon}` : undefined}
              >
                <Icon name={it.icon} size={26} dim={!active(it.href)} />
              </span>
              {it.label}
            </L>
          </li>
        ))}
      </ul>
    </nav>
  );
}
