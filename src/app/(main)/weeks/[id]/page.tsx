import { notFound } from "next/navigation";
import Link from "next/link";
import WeekView from "@/components/WeekView";
import { createClient } from "@/lib/supabase/server";
import { normalizeWeek } from "@/lib/types";
import { getT } from "@/lib/i18n-server";

export default async function WeekPage({ params }: PageProps<"/weeks/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("weeks").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const { t, lang } = await getT();
  return (
    <>
      <Link href="/weeks" className="text-sm text-muted">{t.week.back}</Link>
      <WeekView week={normalizeWeek(data)} t={t} lang={lang} />
    </>
  );
}
