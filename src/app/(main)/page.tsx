import Link from "next/link";
import WeekView from "@/components/WeekView";
import { createClient } from "@/lib/supabase/server";
import { normalizeWeek } from "@/lib/types";
import { requireMember } from "@/lib/auth";
import Greeting from "@/components/Greeting";

export default async function Home() {
  const { profile } = await requireMember();
  const name = profile.nickname || profile.name;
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
        <Greeting name={name} />
        <div className="card text-center">
          <p className="font-serif text-lg">아직 올라온 주보가 없어요.</p>
          <p className="mt-1 text-sm text-muted">
            곧 이번 주 예배와 소식이 올라올 거예요.
          </p>
        </div>
      </>
    );
  }
  return (
    <>
      <Greeting name={name} />
      <WeekView week={normalizeWeek(data)} />
      <div className="mt-6 text-center">
        <Link href="/weeks" className="btn-ghost">
          지난 주보 보기
        </Link>
      </div>
    </>
  );
}
