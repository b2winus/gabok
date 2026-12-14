import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { isServiceType } from "@/lib/types";

export default async function WeeksPage({ searchParams }: PageProps<"/weeks">) {
  const sp = await searchParams;
  const type = isServiceType(sp.type) ? sp.type : null;
  const supabase = await createClient();
  let q = supabase
    .from("weeks")
    .select("id, service_date, service_type, title, sermon, praise")
    .eq("status", "published")
    .order("service_date", { ascending: false, nullsFirst: false })
    .limit(200);
  if (type) q = q.eq("service_type", type);
  const { data } = await q;
  const { t, lang } = await getT();

  const filters = [
    { value: null, label: t.service.all },
    { value: "sunday", label: `⛪ ${t.service.sunday}` },
    { value: "gathering", label: `🌱 ${t.service.gathering}` },
  ];

  return (
    <div>
      <h1 className="px-1 pt-2 font-serif text-2xl font-bold">{t.week.pastTitle}</h1>
      <div className="mt-3 flex flex-wrap gap-2 px-1">
        {filters.map((f) => (
          <Link
            key={f.value ?? "all"}
            href={f.value ? `/weeks?type=${f.value}` : "/weeks"}
            className={`rounded-full border px-3 py-1 text-sm ${type === f.value ? "border-accent bg-accent text-white" : "border-line bg-white text-muted"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      <ul className="mt-4 grid gap-2 md:grid-cols-2 md:gap-3">
        {(data ?? []).map((w) => (
          <li key={w.id}>
            <Link href={`/weeks/${w.id}`} className="card block p-4 hover:border-accent/40">
              <p className="flex items-center gap-2 text-xs text-muted">
                {formatDate(w.service_date, lang)}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    w.service_type === "gathering" ? "bg-emerald-50 text-emerald-700" : "bg-accent-soft text-accent"
                  }`}
                >
                  {w.service_type === "gathering" ? `🌱 ${t.service.short.gathering}` : `⛪ ${t.service.short.sunday}`}
                </span>
                {w.praise && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700">{w.praise.kind === "afternoon" ? `🕑 ${t.service.short.afternoon}` : `🎶 ${t.service.short.praise}`}</span>}
              </p>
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
