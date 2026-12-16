import Link from "next/link";
import { notFound } from "next/navigation";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { atLeast } from "@/lib/types";
import { SQUARE_COLUMNS, toView } from "@/lib/square";
import { Thread } from "@/components/Square";

/** 광장 글 하나와 댓글 스레드 */
export default async function SquareThreadPage({ params }: PageProps<"/community/square/[id]">) {
  const { profile, userId } = await requireGrade("youth");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { t } = await getT();
  const admin = createAdminClient();
  const [rootRes, repliesRes] = await Promise.all([
    admin.from("square_posts").select(SQUARE_COLUMNS).eq("id", id).is("root_id", null).maybeSingle(),
    admin.from("square_posts").select(SQUARE_COLUMNS).eq("root_id", id).order("created_at", { ascending: true }).limit(1000),
  ]);
  if (!rootRes.data) notFound();
  type Row = Parameters<typeof toView>[0];
  const root = toView(rootRes.data as unknown as Row);
  const replies = ((repliesRes.data ?? []) as unknown as Row[]).map(toView);

  return (
    <div className="mx-auto max-w-2xl space-y-3 pt-2">
      <Link href="/community/square" className="px-1 text-sm text-muted">
        ← {t.square.back}
      </Link>
      <Thread root={root} replies={replies} me={userId} isAdmin={atLeast(profile, "admin")} />
    </div>
  );
}
