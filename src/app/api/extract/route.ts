import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { extractWeek } from "@/lib/extract";

export const maxDuration = 300;

type Body = { files: { path: string; name: string; mime: string }[]; hint?: string };

/** 올린 파일들을 Claude로 정리해 '임시저장' 주차로 만들기 */
export async function POST(request: Request) {
  const s = await getSession();
  if (!s || s.profile.role !== "admin") {
    return NextResponse.json({ error: "관리자만 할 수 있어요." }, { status: 403 });
  }
  const { files, hint } = (await request.json()) as Body;
  if (!files?.length) return NextResponse.json({ error: "파일이 없어요." }, { status: 400 });

  const admin = createAdminClient();
  try {
    const inputs = await Promise.all(
      files.map(async (f) => {
        const { data, error } = await admin.storage.from("bulletins").download(f.path);
        if (error || !data) throw new Error(`파일을 불러오지 못했어요: ${f.name}`);
        return { bytes: Buffer.from(await data.arrayBuffer()), mime: f.mime, name: f.name };
      }),
    );
    const week = await extractWeek(inputs, hint);
    const { data, error } = await admin
      .from("weeks")
      .insert({
        service_date: /^\d{4}-\d{2}-\d{2}$/.test(week.service_date) ? week.service_date : null,
        title: week.title,
        sermon: week.sermon,
        worship_order: week.worship_order,
        announcements: week.announcements,
        prayer_requests: week.prayer_requests,
        notes: week.notes,
        status: "draft",
        source_path: files.map((f) => f.path).join("\n"),
        source_name: files.map((f) => f.name).join(", "),
        created_by: s.userId,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ id: data.id });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
