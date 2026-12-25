import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { aiEnabled, extractWeek } from "@/lib/extract";
import { insertDraftWeek } from "@/lib/weeks";

export const maxDuration = 300;

type Body = {
  files: { path: string; name: string; mime: string }[];
  hint?: string;
  mode?: "week" | "sermon";
  /** 관리자가 고른 예배 종류. 없으면 AI가 판단 */
  serviceType?: "sunday" | "gathering" | "special";
};

/** 올린 파일들을 Claude로 정리해 '임시저장' 주차로 만들기 */
export async function POST(request: Request) {
  const s = await getSession();
  if (!s || s.profile.role !== "admin") {
    return NextResponse.json({ error: "관리자만 할 수 있어요." }, { status: 403 });
  }
  if (!aiEnabled()) {
    return NextResponse.json({ error: "AI 키가 설정되지 않았어요. '복사·붙여넣기'로 정리해 주세요." }, { status: 400 });
  }
  const { files, hint, mode, serviceType } = (await request.json()) as Body;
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
    if (mode === "sermon") {
      const week = await extractWeek(inputs, `설교 슬라이드입니다. 말씀(sermon: 제목, 설교자, 본문, 요약, 소그룹 나눔 질문) 위주로 정리해 주세요. ${hint ?? ""}`);
      return NextResponse.json({ sermon: week.sermon, slides: files });
    }
    const typeHint =
      serviceType === "sunday"
        ? "이 자료는 11시 주일예배 주보입니다. "
        : serviceType === "gathering"
          ? "이 자료는 1시 20분 가복청년 전체모임 자료입니다. "
          : serviceType === "special"
            ? "이 자료는 주일이 아닌 날 드리는 특별예배 자료입니다. 자료에 적힌 예배 날짜와 시각을 그대로 써 주세요. "
            : "";
    const week = await extractWeek(inputs, typeHint + (hint ?? ""));
    if (serviceType) week.service_type = serviceType;
    const id = await insertDraftWeek(week, s.userId, {
      paths: files.map((f) => f.path),
      names: files.map((f) => f.name),
    });
    return NextResponse.json({ id });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
