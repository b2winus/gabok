import Link from "next/link";
import WeekView from "@/components/WeekView";
import { createClient } from "@/lib/supabase/server";
import { normalizeWeek, type ServiceType } from "@/lib/types";
import { requireMember } from "@/lib/auth";
import Greeting from "@/components/Greeting";
import { getT } from "@/lib/i18n-server";
import { Suspense } from "react";
import SermonVideos from "@/components/SermonVideos";
import { CHANNEL_URL, latestSermons } from "@/lib/youtube";

/** 유튜브 최신 설교 (못 가져오면 안 보임). 주보 화면을 기다리게 하지 않도록 따로 불러옴 */
async function Sermons() {
  const videos = await latestSermons();
  return videos.length ? <SermonVideos videos={videos} channelUrl={CHANNEL_URL} /> : null;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const { profile } = await requireMember();
  const name = profile.nickname || profile.name;
  const { t, lang } = await getT();
  const sp = await searchParams;
  const supabase = await createClient();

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
      <div className="mt-6 text-center">
        <Link href="/weeks" className="btn-ghost">
          {t.week.past}
        </Link>
      </div>
    </>
  );
}
