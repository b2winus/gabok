import Fi from "@/components/Fi";
import Link from "next/link";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { SQUARE_COLUMNS, toView, type SquareView } from "@/lib/square";
import { Composer, PostCard } from "@/components/Square";

const PAGE = 30;

/** 광장: 회원 누구나 글을 올리고, 최근에 이야기가 오간 글이 위로 */
export default async function SquarePage({ searchParams }: PageProps<"/community/square">) {
  await requireGrade("youth");
  const { t } = await getT();
  const sp = await searchParams;
  const before = typeof sp.before === "string" && !Number.isNaN(Date.parse(sp.before)) ? sp.before : null;
  let q = createAdminClient().from("square_posts").select(SQUARE_COLUMNS).is("root_id", null).order("last_at", { ascending: false }).limit(PAGE);
  if (before) q = q.lt("last_at", before);
  const { data } = await q;
  const posts = ((data ?? []) as unknown as Parameters<typeof toView>[0][]).map(toView).filter((p) => !p.deleted || p.reply_count > 0) as SquareView[];
  const last = data?.length === PAGE ? (data[data.length - 1] as { last_at: string }).last_at : null;

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-end justify-between px-1">
        <div>
          <Link href="/community" className="text-sm text-muted">
            ← {t.nav.community}
          </Link>
          <h1 className="mt-1 font-serif text-2xl font-bold"><Fi name="comments" size={14} className="mr-1 align-[-0.15em]" />{t.square.title}</h1>
          <p className="text-sm text-muted">{t.square.sub}</p>
        </div>
      </div>
      {!before && (
        <section className="card">
          <Composer placeholder={t.square.placeholder} />
        </section>
      )}
      {posts.length ? (
        <div className="space-y-3 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
          {posts.map((p) => (
            <PostCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <p className="card text-sm text-muted">{t.square.empty}</p>
      )}
      {last && (
        <Link href={`/community/square?before=${encodeURIComponent(last)}`} className="btn-ghost w-full">
          {t.square.more}
        </Link>
      )}
    </div>
  );
}
