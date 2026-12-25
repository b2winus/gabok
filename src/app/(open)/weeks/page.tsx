import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import WeekListItem, { WEEK_ROW_COLUMNS, type WeekRow } from "@/components/WeekListItem";
import { getT } from "@/lib/i18n-server";
import { isServiceType } from "@/lib/types";

export default async function WeeksPage({ searchParams }: PageProps<"/weeks">) {
  const sp = await searchParams;
  const type = isServiceType(sp.type) ? sp.type : null;
  const supabase = createAdminClient();
  let q = supabase
    .from("weeks")
    .select(WEEK_ROW_COLUMNS)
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
    { value: "special", label: `✨ ${t.service.special}` },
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
            <WeekListItem w={w as WeekRow} t={t} lang={lang} />
          </li>
        ))}
        {!data?.length && <p className="card text-center text-sm text-muted">{t.week.none}</p>}
      </ul>
    </div>
  );
}
