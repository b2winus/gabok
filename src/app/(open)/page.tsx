import Link from "next/link";
import WeekView from "@/components/WeekView";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizeWeek, type ServiceType } from "@/lib/types";
import { getViewer } from "@/lib/auth";
import Greeting from "@/components/Greeting";
import { getT } from "@/lib/i18n-server";
import { Suspense } from "react";
import SermonVideos from "@/components/SermonVideos";
import { CHANNEL_URL, latestSermons } from "@/lib/youtube";
import WeekListItem, { WEEK_ROW_COLUMNS, type WeekRow } from "@/components/WeekListItem";
import type { Dict, Lang } from "@/lib/i18n";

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

/** 유튜브 최신 설교 (못 가져오면 안 보임). 주보 화면을 기다리게 하지 않도록 따로 불러옴 */
async function Sermons() {
  const videos = await latestSermons();
  return videos.length ? <SermonVideos videos={videos} channelUrl={CHANNEL_URL} /> : null;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  // 비회원도 둘러볼 수 있음 (게시된 주보만)
  const viewer = await getViewer();
  const name = viewer ? viewer.profile.nickname || viewer.profile.name : "";
  const { t, lang } = await getT();
  const sp = await searchParams;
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
  const [{ data: sunday }, { data: gathering }] = await Promise.all([latest("sunday"), latest("gathering")]);

  if (!sunday && !gathering) {
    return (
      <>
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

  const both = sunday && gathering;
  const tab: ServiceType = both ? (sp.s === "gathering" ? "gathering" : "sunday") : sunday ? "sunday" : "gathering";
  const data = tab === "sunday" ? sunday : gathering;
  const tabs = [
    { value: "sunday" as const, icon: "⛪", label: t.service.sunday },
    { value: "gathering" as const, icon: "🌱", label: t.service.gathering },
  ];

  return (
    <>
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
      {both && (
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-white p-1 text-sm md:mx-auto md:max-w-md">
          {tabs.map((x) => (
            <Link
              key={x.value}
              href={x.value === "sunday" ? "/" : "/?s=gathering"}
              className={`rounded-lg px-3 py-2 text-center ${tab === x.value ? "bg-accent font-semibold text-white" : "text-muted"}`}
            >
              {x.icon} {x.label}
            </Link>
          ))}
        </div>
      )}
      <WeekView week={normalizeWeek(data)} t={t} lang={lang} />
      <Suspense>
        <PastWeeks exclude={[sunday?.id, gathering?.id].filter((x): x is string => !!x)} t={t} lang={lang} />
      </Suspense>
    </>
  );
}
