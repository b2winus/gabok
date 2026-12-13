"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateMyProfile(input: {
  name: string;
  nickname: string;
  phone: string;
  birthdate: string;
  gender: string;
  baptism: string;
}) {
  const s = await getSession();
  if (!s) return { error: "로그인이 필요해요." };
  const { error } = await createAdminClient()
    .from("profiles")
    .update({
      name: input.name.trim(),
      nickname: input.nickname.trim(),
      phone: input.phone,
      birthdate: input.birthdate || null,
      gender: input.gender || null,
      baptism: input.baptism || null,
    })
    .eq("id", s.userId);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
