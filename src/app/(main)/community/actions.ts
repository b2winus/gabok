"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/types";

async function officer() {
  const s = await getSession();
  if (!s || !atLeast(s.profile, "officer")) throw new Error("임원만 할 수 있어요.");
  return s;
}

export async function postOfficerNotice(input: { title: string; body: string; pinned: boolean }) {
  const s = await officer();
  const title = input.title.trim();
  if (!title) return { error: "제목을 적어 주세요." };
  const { error } = await createAdminClient()
    .from("officer_notices")
    .insert({ title, body: input.body.trim(), pinned: input.pinned, author_id: s.userId });
  if (error) return { error: error.message };
  revalidatePath("/community");
  return { ok: true };
}

export async function deleteOfficerNotice(id: string) {
  const s = await officer();
  const admin = createAdminClient();
  const { data } = await admin.from("officer_notices").select("author_id").eq("id", id).maybeSingle();
  if (data && data.author_id !== s.userId && !atLeast(s.profile, "admin")) return { error: "쓴 사람이나 관리자만 지울 수 있어요." };
  const { error } = await admin.from("officer_notices").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/community");
  return { ok: true };
}
