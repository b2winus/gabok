import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { signOut } from "@/app/actions";
import { getT } from "@/lib/i18n-server";

export default async function PendingPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.profile.approved || s.profile.role === "admin") redirect("/");
  const { t } = await getT();
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="font-serif text-2xl font-bold text-accent">{t.appName}</p>
      <div className="card mt-6 w-full">
        <p className="text-lg font-semibold">{t.pending.welcome(s.profile.name)}</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          {t.pending.body[0]}
          <br />
          {t.pending.body[1]}
        </p>
      </div>
      <form action={signOut} className="mt-4">
        <button className="text-sm text-muted underline">{t.pending.other}</button>
      </form>
    </main>
  );
}
