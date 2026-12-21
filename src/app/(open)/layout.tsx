import Link from "next/link";
import Header from "@/components/Header";
import NavLinks from "@/components/NavLinks";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";

const WALKED_BEFORE = "https://walkedbefore.vercel.app/";

/** 첫 화면·주보·소식: 회원이 아니어도 둘러볼 수 있음 */
export default async function OpenLayout({ children }: LayoutProps<"/">) {
  const s = await getViewer();
  const main = (
    <main className="mx-auto max-w-2xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom)-18px)] pt-4 md:max-w-5xl md:px-8 lg:pb-16 md:pt-6">{children}</main>
  );
  if (s)
    return (
      <>
        <Header profile={s.profile} userId={s.userId} />
        {main}
      </>
    );
  const { t } = await getT();
  const items = [
    { href: "/", label: t.nav.home, icon: "home" },
    { href: "/news", label: t.nav.news, icon: "news" },
    { href: WALKED_BEFORE, label: t.nav.walked, icon: "walked", external: true },
  ];
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3 md:max-w-5xl md:px-8">
          <Link href="/welcome" className="flex items-baseline gap-2">
            <span className="whitespace-nowrap font-serif text-lg font-bold text-accent md:text-xl">{t.appName}</span>
            <span className="whitespace-nowrap text-xs text-muted lg:hidden xl:inline">{t.church}</span>
          </Link>
          <NavLinks items={items} variant="top" />
          <Link href="/login" className="btn ml-auto shrink-0 px-3 py-1.5 text-xs">
            {t.guest.login}
          </Link>
        </div>
      </header>
      <NavLinks items={items} variant="bottom" />
      {main}
    </>
  );
}
