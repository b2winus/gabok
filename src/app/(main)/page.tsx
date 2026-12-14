import Link from "next/link";
import WeekView from "@/components/WeekView";
import { createClient } from "@/lib/supabase/server";
import { normalizeWeek } from "@/lib/types";
import { requireMember } from "@/lib/auth";
import Greeting from "@/components/Greeting";
import { getT } from "@/lib/i18n-server";

export default async function Home() {
  const { profile } = await requireMember();
  const name = profile.nickname || profile.name;
  const { t, lang } = await getT();
  const supabase = await createClient();
  const { data } = await supabase
    .from("weeks")
    .select("*")
    .eq("status", "published")
    .order("service_date", { ascending: false, nullsFirst: false })
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return (
      <>
        <Greeting name={name} t={t} />
        <div className="card text-center">
          <p className="font-serif text-lg">{t.week.empty}</p>
          <p className="mt-1 text-sm text-muted">
            {t.week.emptySub}
          </p>
        </div>
      </>
    );
  }
  return (
    <>
      <Greeting name={name} t={t} />
      <WeekView week={normalizeWeek(data)} t={t} lang={lang} />
      <div className="mt-6 text-center">
        <Link href="/weeks" className="btn-ghost">
          {t.week.past}
        </Link>
      </div>
    </>
  );
}
