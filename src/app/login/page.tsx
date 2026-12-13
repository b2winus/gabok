import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/";
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      <div className="text-center">
        <p className="label">보성교회</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-accent">가복청년</h1>
        <p className="mt-2 text-sm text-muted">이번 주 예배와 말씀, 소식</p>
      </div>
      <LoginForm next={next} />
    </main>
  );
}
