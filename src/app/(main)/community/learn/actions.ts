"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";
import { cleanFiles, isLessonCategory, lessonTarget, splitRefs, type LessonFile } from "@/lib/learn";

export type LessonInput = {
  category: string;
  title: string;
  summary: string;
  body: string;
  refs: string;
  images: string[];
  files: LessonFile[];
};

/** 배움터 글은 임원·부장·교역자·관리자만 */
async function editor() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return atLeast(s.profile, "officer") ? s : null;
}

export async function saveLesson(input: LessonInput, id?: string): Promise<{ error?: string; id?: string }> {
  const s = await editor();
  if (!s) return { error: "배움터 글은 임원·부장·교역자·관리자만 올릴 수 있어요." };
  const title = input.title.trim().slice(0, 200);
  if (!title) return { error: "제목을 적어 주세요." };
  const row = {
    category: isLessonCategory(input.category) ? input.category : "bible",
    title,
    summary: input.summary.trim().slice(0, 300),
    body: input.body.trim().slice(0, 20000),
    refs: splitRefs(input.refs).join("; ").slice(0, 500),
    images: (input.images ?? []).filter((u) => typeof u === "string" && /^\/api\/img\/\d{4}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(u)).slice(0, 10),
    files: cleanFiles(input.files),
  };
  const admin = createAdminClient();
  const res = id
    ? await admin.from("lessons").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id).select("id").maybeSingle()
    : await admin.from("lessons").insert({ ...row, author_id: s.userId }).select("id").maybeSingle();
  if (res.error) return { error: res.error.message.includes("files") ? "PDF 첨부 칸이 아직 없어요. 관리자에게 알려 주세요." : res.error.message.includes("lessons") ? "배움터 표가 아직 없어요. 관리자에게 알려 주세요." : res.error.message };
  revalidatePath("/community");
  return { id: res.data?.id ?? id };
}

export async function deleteLesson(id: string): Promise<{ error?: string }> {
  const s = await editor();
  if (!s) return { error: "임원 이상만 지울 수 있어요." };
  const admin = createAdminClient();
  await admin.from("comments").delete().eq("target", lessonTarget(id));
  const { error } = await admin.from("lessons").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/community");
  return {};
}
