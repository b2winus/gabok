import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizeWeek } from "@/lib/types";
import Editor from "./Editor";
import { aiEnabled, manualSermonPrompt } from "@/lib/extract";

export default async function EditWeekPage({ params }: PageProps<"/admin/weeks/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { data } = await createAdminClient().from("weeks").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <>
      <Link href="/admin" className="text-sm text-muted">← 관리</Link>
      <Editor initial={normalizeWeek(data)} ai={aiEnabled()} sermonPrompt={manualSermonPrompt()} />
    </>
  );
}
