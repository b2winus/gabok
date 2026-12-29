import { notFound } from "next/navigation";
import Link from "next/link";
import WeekView, { guestSafe } from "@/components/WeekView";
import { createAdminClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { atLeast } from "@/lib/types";
import { normalizeWeek } from "@/lib/types";
import { getT } from "@/lib/i18n-server";

export default async function WeekPage({ params }: PageProps<"/weeks/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const viewer = await getViewer();
  const { data } = await createAdminClient().from("weeks").select("*").eq("id", id).maybeSingle();
  // 게시 전 주보는 관리자만
  if (!data || (data.status !== "published" && !(viewer && atLeast(viewer.profile, "admin")))) notFound();
  const { t, lang } = await getT();
  return (
    <>
      <Link href="/weeks" className="text-sm text-muted">{t.week.back}</Link>
      <WeekView week={guestSafe(normalizeWeek(data), !viewer)} t={t} lang={lang} guest={!viewer} />
    </>
  );
}
