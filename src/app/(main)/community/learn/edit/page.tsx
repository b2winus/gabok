import Link from "next/link";
import { notFound } from "next/navigation";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { isLessonCategory, type Lesson } from "@/lib/learn";
import LessonForm from "./LessonForm";

/** 배움터 글 쓰기·고치기 (임원급 이상) */
export default async function LessonEditPage({ searchParams }: PageProps<"/community/learn/edit">) {
  await requireGrade("officer");
  const sp = await searchParams;
  const id = typeof sp.id === "string" && /^[0-9a-f-]{36}$/.test(sp.id) ? sp.id : undefined;
  let l: Lesson | null = null;
  if (id) {
    const { data } = await createAdminClient().from("lessons").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    l = data as Lesson;
  }
  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold">{l ? "배움터 글 고치기" : "배움터 새 글"}</h1>
        <Link href={l ? `/community/learn/${l.id}` : "/community/learn"} className="text-sm text-muted">
          배움터로
        </Link>
      </div>
      <LessonForm
        id={l?.id}
        initial={{
          category: l?.category ?? (isLessonCategory(sp.c) ? sp.c : "bible"),
          title: l?.title ?? "",
          summary: l?.summary ?? "",
          body: l?.body ?? "",
          refs: l?.refs ?? "",
          images: l?.images ?? [],
          files: l?.files ?? [],
        }}
      />
    </div>
  );
}
