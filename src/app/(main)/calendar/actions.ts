"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { allMembers, notify } from "@/lib/push";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { atLeast, isNewsCategory } from "@/lib/types";

export type EventInput = {
  category: string;
  title: string;
  summary: string;
  body: string;
  contact: string;
  tags: string;
  start_date: string;
  end_date: string;
  time: string;
  place: string;
  address: string;
  /** 첨부 사진 공개 주소 */
  images: string[];
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 일정은 임원급(임원·부장·교역자) 이상과 관리자만 올리고 고칠 수 있음 */
async function editor() {
  const s = await getSession();
  if (!s || (!s.profile.approved && s.profile.role !== "admin")) return null;
  return atLeast(s.profile, "officer") ? s : null;
}

export async function saveEvent(input: EventInput, id?: string): Promise<{ error?: string; date?: string | null }> {
  const s = await editor();
  if (!s) return { error: "공지·일정은 임원·부장·교역자·관리자만 올릴 수 있어요." };
  const title = input.title.trim().slice(0, 200);
  if (!title) return { error: "제목을 적어 주세요." };
  // 날짜는 선택: 있으면 캘린더에도 나옴
  const start = DATE.test(input.start_date) ? input.start_date : null;
  const end = start && DATE.test(input.end_date) && input.end_date > start ? input.end_date : null;
  const tags = [...new Set(input.tags.split(/[,\s#]+/).map((x) => x.trim()).filter(Boolean))].slice(0, 10).map((x) => x.slice(0, 30));
  const row = {
    category: isNewsCategory(input.category) ? input.category : "youth",
    title,
    summary: input.summary.trim().slice(0, 300),
    body: input.body.trim().slice(0, 5000),
    contact: input.contact.trim().slice(0, 200),
    tags,
    start_date: start,
    end_date: end,
    time: start && /^\d{2}:\d{2}$/.test(input.time) ? input.time : "",
    place: input.place.trim().slice(0, 200),
    address: input.address.trim().slice(0, 300),
    // 우리 사진 주소만, 최대 10장
    images: (input.images ?? []).filter((u) => typeof u === "string" && /^\/api\/img\/\d{4}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(u)).slice(0, 10),
  };
  const admin = createAdminClient();
  const { data: made, error } = id
    ? await admin.from("events").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id).select("id").maybeSingle()
    : await admin.from("events").insert({ ...row, author_id: s.userId }).select("id").maybeSingle();
  if (error) return { error: error.message.includes("events") ? "일정 표가 아직 없어요. 관리자에게 알려 주세요." : error.message };
  revalidatePath("/calendar");
  revalidatePath("/news");
  // 새로 올린 소식만 알림 (고칠 때는 X)
  if (!id && made?.id) {
    const newId = made.id as string;
    after(async () =>
      notify(await allMembers(s.userId), "news", {
        title: `📢 ${row.title}`,
        body: row.summary || row.body.slice(0, 120),
        url: `/news?c=${row.category}#e-${newId}`,
        tag: `news-${newId}`,
      }),
    );
  }
  return { date: row.start_date };
}

export async function deleteEvent(id: string): Promise<{ error?: string }> {
  const s = await editor();
  if (!s) return { error: "권한이 없어요." };
  const { error } = await createAdminClient().from("events").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/calendar");
  revalidatePath("/news");
  return {};
}
