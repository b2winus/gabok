import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { getT } from "@/lib/i18n-server";

export default async function WeeksPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("weeks")
    .select("id, service_date, title, sermon")
    .eq("status", "published")
    .order("service_date", { ascending: false, nullsFirst: false })
    .limit(200);
  const { t, lang } = await getT();

  return (
    <div>
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">{t.week.pastTitle}</h1>
      <ul className="mt-4 grid gap-2 md:grid-cols-2 md:gap-3">
        {(data ?? []).map((w) => (
          <li key={w.id}>
            <Link href={`/weeks/${w.id}`} className="card block p-4 hover:border-accent/40">
              <p className="text-xs text-muted">{formatDate(w.service_date, lang)}</p>
              <p className="mt-0.5 font-semibold">{w.title || t.week.defaultTitle}</p>
              {w.sermon?.title && (
                <p className="mt-0.5 text-sm text-ink/70">
                  {w.sermon.title}
                  {w.sermon.passages?.[0]?.reference ? ` · ${w.sermon.passages[0].reference}` : ""}
                </p>
              )}
            </Link>
          </li>
        ))}
        {!data?.length && <p className="card text-center text-sm text-muted">{t.week.none}</p>}
      </ul>
    </div>
  );
}
