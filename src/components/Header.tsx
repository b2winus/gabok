import Link from "next/link";
import type { Profile } from "@/lib/types";
import { signOut } from "@/app/actions";

export default function Header({ profile }: { profile: Profile }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-serif text-lg font-bold text-accent">가복청년</span>
          <span className="text-xs text-muted">보성교회</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/" className="rounded-lg px-2.5 py-1.5 hover:bg-white">이번 주</Link>
          <Link href="/weeks" className="rounded-lg px-2.5 py-1.5 hover:bg-white">지난 주보</Link>
          {profile.role === "admin" && (
            <Link href="/admin" className="rounded-lg px-2.5 py-1.5 font-semibold text-accent hover:bg-white">
              관리
            </Link>
          )}
          <form action={signOut}>
            <button className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-white" title={profile.name}>
              로그아웃
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
