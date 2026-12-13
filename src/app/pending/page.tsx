import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { signOut } from "@/app/actions";

export default async function PendingPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.profile.approved || s.profile.role === "admin") redirect("/");
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="font-serif text-2xl font-bold text-accent">가복청년</p>
      <div className="card mt-6 w-full">
        <p className="text-lg font-semibold">{s.profile.name || "청년"}님, 가입을 환영해요!</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          임원이 확인하고 승인하면 이번 주 예배와 소식을 볼 수 있어요.
          <br />
          승인 뒤 이 화면을 새로고침해 주세요.
        </p>
      </div>
      <form action={signOut} className="mt-4">
        <button className="text-sm text-muted underline">다른 계정으로 로그인</button>
      </form>
    </main>
  );
}
