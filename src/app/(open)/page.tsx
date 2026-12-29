import { FINANCE_FORM } from "@/lib/links";
import QuickIcon from "@/components/QuickIcon";
import Fi from "@/components/Fi";
import Onboarding from "@/components/Onboarding";
import { cookies } from "next/headers";
import Link from "next/link";
import WeekView, { guestSafe } from "@/components/WeekView";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast, normalizeWeek, type ServiceType } from "@/lib/types";
import { getViewer } from "@/lib/auth";
import Greeting from "@/components/Greeting";
import { getT } from "@/lib/i18n-server";
import { Suspense } from "react";
import SermonVideos from "@/components/SermonVideos";
import { CHANNEL_URL, latestSermons } from "@/lib/youtube";
import WeekListItem, { WEEK_ROW_COLUMNS, type WeekRow } from "@/components/WeekListItem";
import type { Dict, Lang } from "@/lib/i18n";
import { addDays, todayKST } from "@/lib/calendar";

/** 첫 화면 아래: 지난 주보 몇 개 + 전체 보기 */
async function PastWeeks({ exclude, t, lang }: { exclude: string[]; t: Dict; lang: Lang }) {
  const supabase = createAdminClient();
  let q = supabase
    .from("weeks")
    .select(WEEK_ROW_COLUMNS)
    .eq("status", "published")
    .order("service_date", { ascending: false, nullsFirst: false })
    .order("published_at", { ascending: false })
    .limit(6);
  if (exclude.length) q = q.not("id", "in", `(${exclude.join(",")})`);
  const { data } = await q;
  // 지난 주보가 아직 없어도 전체 목록으로 가는 길은 늘 보이게
  if (!data?.length)
    return (
      <div className="mt-8 text-center">
        <Link href="/weeks" className="btn-ghost">
          {t.week.past}
        </Link>
      </div>
    );
  return (
    <section className="mt-8">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h2 className="font-serif text-lg font-bold">{t.week.pastTitle}</h2>
        <Link href="/weeks" className="text-sm text-accent hover:underline">
          {t.week.past} →
        </Link>
      </div>
      <ul className="grid gap-2 md:grid-cols-2 md:gap-3">
        {data.map((w) => (
          <li key={w.id}>
            <WeekListItem w={w as WeekRow} t={t} lang={lang} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 특별예배 여럿 중 첫 화면에 띄울 것: 오늘 것 → 앞으로 가장 가까운 것 → 가장 최근에 지난 것 */
function pickSpecial<T extends { service_date: string | null }>(rows: T[], today: string): T | null {
  const dated = rows.filter((r) => !!r.service_date);
  return (
    dated.find((r) => r.service_date === today) ??
    dated.find((r) => r.service_date! > today) ??
    dated.filter((r) => r.service_date! < today).pop() ??
    null
  );
}

/** 유튜브 최신 설교 (못 가져오면 안 보임). 주보 화면을 기다리게 하지 않도록 따로 불러옴 */
async function Sermons() {
  const videos = await latestSermons();
  return videos.length ? <SermonVideos videos={videos} channelUrl={CHANNEL_URL} /> : null;
}

function HomeQuick({ t, youth, prayer }: { t: Dict; youth: boolean; prayer: boolean }) {
  const q = t.quick;
  const items = [
    { href: FINANCE_FORM, icon: "🧾", fi: "receipt", label: q.finance, ext: true },
    ...(youth ? [{ href: "/calendar", icon: "📅", fi: "calendar", label: q.calendar }] : []),
    { href: "/inbox", icon: "💬", fi: "comment-dots", label: q.messages },
    ...(prayer ? [{ href: "#prayer", icon: "🙏", fi: "hands-heart", label: q.prayer }] : []),
    { href: "/me#map", icon: "📍", fi: "marker", label: q.map },
  ];
  return (
    <nav aria-label={q.title} className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
      {items.map((it) => {
        const cls = "flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-sm hover:border-accent/40 active:bg-accent-soft";
        return it.ext ? (
          <a key={it.href} href={it.href} target="_blank" rel="noopener noreferrer" className={cls}><QuickIcon item={it} size={18} />{it.label}</a>
        ) : (
          <Link key={it.href} href={it.href} className={cls}><QuickIcon item={it} size={18} />{it.label}</Link>
        );
      })}
    </nav>
  );
}

export default async function Home({ searchParams }: PageProps<"/">) {
  // 비회원도 둘러볼 수 있음 (게시된 주보만)
  const viewer = await getViewer();
  const name = viewer ? viewer.profile.nickname || viewer.profile.name : "";
  const { t, lang } = await getT();
  const sp = await searchParams;
  const showGuide = !!viewer && ((await cookies()).get("onb")?.value !== "1" || sp.guide === "1");
  const supabase = createAdminClient();

  // 주일예배 주보와 가복청년 전체모임 주보를 각각 최신 것으로
  const latest = (type: ServiceType) =>
    supabase
      .from("weeks")
      .select("*")
      .eq("status", "published")
      .eq("service_type", type)
      .order("service_date", { ascending: false, nullsFirst: false })
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle();
  // 특별예배(주중 성탄절 예배 등): 지난 6일 ~ 앞으로 7일 안의 것 중 오늘에 가장 가까운 것
  const today = todayKST();
  const specials = supabase
    .from("weeks")
    .select("*")
    .eq("status", "published")
    .eq("service_type", "special")
    .gte("service_date", addDays(today, -6))
    .lte("service_date", addDays(today, 7))
    .order("service_date", { ascending: true })
    .limit(10);
  const [{ data: sunday }, { data: gathering }, { data: specialRows }] = await Promise.all([latest("sunday"), latest("gathering"), specials]);
  const special = pickSpecial(specialRows ?? [], today);

  if (!sunday && !gathering && !special) {
    return (
      <>
        {showGuide && <Onboarding name={name} />}
      <Greeting name={name} t={t} />
      {!viewer && (
        <Link href="/login" className="mb-4 flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent-soft/50 px-4 py-3 text-sm">
          <span className="flex-1">{t.guest.banner}</span>
          <span className="btn shrink-0 px-3 py-1.5 text-xs">{t.guest.join}</span>
        </Link>
      )}
        <Suspense>
          <Sermons />
        </Suspense>
        <div className="card text-center">
          <p className="font-serif text-lg">{t.week.empty}</p>
          <p className="mt-1 text-sm text-muted">{t.week.emptySub}</p>
        </div>
      </>
    );
  }

  const byType = { sunday, gathering, special } as Record<ServiceType, typeof sunday>;
  const tabs = [
    { value: "sunday" as const, icon: "church", label: t.service.sunday },
    { value: "gathering" as const, icon: "seedling", label: t.service.gathering },
    { value: "special" as const, icon: "sparkles", label: t.service.special },
  ].filter((x) => byType[x.value]);
  // 처음엔 특별예배가 오늘이거나 최신 주일 주보보다 뒤 날짜면 특별예배, 아니면 주일예배
  const regularDate = [sunday?.service_date, gathering?.service_date].filter(Boolean).sort().pop() ?? "";
  const specialFirst =
    !!special?.service_date &&
    (special.service_date === today || (regularDate !== today && special.service_date > regularDate));
  const asked = tabs.find((x) => x.value === sp.s)?.value;
  const tab: ServiceType = asked ?? (specialFirst ? "special" : tabs[0].value);
  const data = byType[tab]!;
  const hrefOf = (v: ServiceType) => (v === (specialFirst ? "special" : tabs[0].value) ? "/" : `/?s=${v}`);

  return (
    <>
      <Greeting name={name} t={t} />
      {!viewer && (
        <Link href="/login" className="mb-4 flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent-soft/50 px-4 py-3 text-sm">
          <span className="flex-1">{t.guest.banner}</span>
          <span className="btn shrink-0 px-3 py-1.5 text-xs">{t.guest.join}</span>
        </Link>
      )}
      {viewer && <HomeQuick t={t} youth={atLeast(viewer.profile, "youth")} prayer={normalizeWeek(data).prayer_requests.length > 0} />}
      <Suspense>
        <Sermons />
      </Suspense>
      {tabs.length > 1 && (
        <div
          className={`mb-4 grid gap-1 rounded-xl bg-white p-1 text-sm md:mx-auto ${tabs.length === 3 ? "grid-cols-3 md:max-w-lg" : "grid-cols-2 md:max-w-md"}`}
        >
          {tabs.map((x) => (
            <Link
              key={x.value}
              href={hrefOf(x.value)}
              className={`rounded-lg px-3 py-2 text-center ${tab === x.value ? "bg-accent font-semibold text-white" : "text-muted"}`}
            >
              <span className="inline-flex items-center gap-1.5"><Fi name={x.icon} size={14} />{x.label}</span>
            </Link>
          ))}
        </div>
      )}
      <WeekView week={guestSafe(normalizeWeek(data), !viewer)} t={t} lang={lang} guest={!viewer} />
      <Suspense>
        <PastWeeks exclude={[sunday?.id, gathering?.id, special?.id].filter((x): x is string => !!x)} t={t} lang={lang} />
      </Suspense>
    </>
  );
}
