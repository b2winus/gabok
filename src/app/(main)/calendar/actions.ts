"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast, isNewsCategory } from "@/lib/types";

export type EventInput = {
  category: string;
  title: string;
  body: string;
  start_date: string;
  end_date: string;
  time: string;
  place: string;
  address: string;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 일정은 임원급(임원·부장·교역자) 이상과 관리자만 올리고 고칠 수 있음 */
async function editor() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return atLeast(s.profile, "officer") ? s : null;
}

export async function saveEvent(input: EventInput, id?: string): Promise<{ error?: string; date?: string }> {
  const s = await editor();
  if (!s) return { error: "일정은 임원·부장·교역자·관리자만 올릴 수 있어요." };
  const title = input.title.trim().slice(0, 200);
  if (!title) return { error: "제목을 적어 주세요." };
  if (!DATE.test(input.start_date)) return { error: "날짜를 골라 주세요." };
  const end = DATE.test(input.end_date) && input.end_date > input.start_date ? input.end_date : null;
  const row = {
    category: isNewsCategory(input.category) ? input.category : "youth",
    title,
    body: input.body.trim().slice(0, 5000),
    start_date: input.start_date,
    end_date: end,
    time: /^\d{2}:\d{2}$/.test(input.time) ? input.time : "",
    place: input.place.trim().slice(0, 200),
    address: input.address.trim().slice(0, 300),
  };
  const admin = createAdminClient();
  const { error } = id
    ? await admin.from("events").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id)
    : await admin.from("events").insert({ ...row, author_id: s.userId });
  if (error) return { error: error.message.includes("events") ? "일정 표가 아직 없어요. 관리자에게 알려 주세요." : error.message };
  revalidatePath("/calendar");
  return { date: row.start_date };
}

export async function deleteEvent(id: string): Promise<{ error?: string }> {
  const s = await editor();
  if (!s) return { error: "권한이 없어요." };
  const { error } = await createAdminClient().from("events").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/calendar");
  return {};
}
