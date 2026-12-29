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
    .limit(2000);
  if (type) q = q.eq("service_type", type);
  const { data } = await q;
  const { t, lang } = await getT();
  const rows = (data ?? []) as WeekRow[];
  // 연도별 → 월별로 묶기 (날짜 없는 주보는 "날짜 미정")
  const yearOf = (w: WeekRow) => (w.service_date ? w.service_date.slice(0, 4) : "");
  const years = [...new Set(rows.map(yearOf))].sort((a, b) => (a === "" ? 1 : b === "" ? -1 : b.localeCompare(a)));
  const yp = sp.y === "none" ? "" : String(sp.y ?? "-");
  const year = sp.y === "all" ? "all" : years.includes(yp) ? yp : years[0] ?? "all";
  const shown = year === "all" ? rows : rows.filter((w) => yearOf(w) === year);
  const groups: { key: string; label: string; items: WeekRow[] }[] = [];
  for (const w of shown) {
    const key = w.service_date ? w.service_date.slice(0, 7) : "none";
    let g = groups.find((x) => x.key === key);
    if (!g) {
      const [yy, mm] = key.split("-");
      const label = key === "none" ? "날짜 미정" : lang === "ko" ? `${year === "all" ? `${yy}년 ` : ""}${Number(mm)}월` : `${yy}-${mm}`;
      g = { key, label, items: [] };
      groups.push(g);
    }
    g.items.push(w);
  }
  const qs = (y: string | null, ty: string | null) => {
    const p = new URLSearchParams();
    if (ty) p.set("type", ty);
    if (y) p.set("y", y);
    const str = p.toString();
    return str ? `/weeks?${str}` : "/weeks";
  };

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
            href={qs(sp.y ? String(sp.y) : null, f.value)}
            className={`rounded-full border px-3 py-1 text-sm ${type === f.value ? "border-accent bg-accent text-white" : "border-line bg-white text-muted"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      {years.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {[...years, "all"].map((y) => (
            <Link key={y || "none"} href={qs(y || "none", type)} className={`shrink-0 rounded-full border px-3 py-1 text-sm ${year === y ? "border-ink bg-ink text-white" : "border-line bg-white text-muted"}`}>
              {y === "all" ? (lang === "ko" ? "전체 연도" : "All years") : y === "" ? (lang === "ko" ? "날짜 미정" : "Undated") : lang === "ko" ? `${y}년` : y}
            </Link>
          ))}
        </div>
      )}
      <div className="mt-4 space-y-3">
        {groups.map((g, i) => (
          <details key={g.key} open={i < 2} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-2 py-1.5 hover:bg-paper">
              <span className="font-serif text-lg font-bold">{g.label}</span>
              <span className="flex items-center gap-2 text-sm text-muted">{g.items.length}<span className="transition-transform group-open:rotate-90">›</span></span>
            </summary>
            <ul className="mt-2 grid gap-2 md:grid-cols-2 md:gap-3">
              {g.items.map((w) => (
                <li key={w.id}>
                  <WeekListItem w={w} t={t} lang={lang} />
                </li>
              ))}
            </ul>
          </details>
        ))}
        {!shown.length && <p className="card text-center text-sm text-muted">{t.week.none}</p>}
      </div>
    </div>
  );
}
