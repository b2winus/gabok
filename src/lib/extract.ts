import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import mammoth from "mammoth";

const WeekSchema = z.object({
  service_date: z.string().describe("예배 날짜 YYYY-MM-DD. 모르면 빈 문자열"),
  title: z.string().describe("이 주의 제목. 예: '2027년 1월 3일 가복청년 예배'"),
  sermon: z.object({
    title: z.string(),
    preacher: z.string(),
    passages: z.array(
      z.object({
        reference: z.string().describe("예: 요한복음 3:16-21"),
        text: z.string().describe("파일에 실린 본문 그대로. 파일에 없으면 빈 문자열"),
      }),
    ),
    summary: z.string().describe("파일에 설교 요약·개요가 있으면 정리. 없으면 빈 문자열"),
  }),
  worship_order: z.array(
    z.object({
      item: z.string().describe("순서 이름. 예: 찬양, 대표기도, 말씀"),
      detail: z.string().describe("곡명, 본문 등 내용"),
      person: z.string().describe("맡은 사람. 없으면 빈 문자열"),
    }),
  ),
  announcements: z.array(
    z.object({
      title: z.string(),
      body: z.string(),
      when: z.string().describe("일시·기한. 없으면 빈 문자열"),
      contact: z.string().describe("문의처. 없으면 빈 문자열"),
    }),
  ),
  prayer_requests: z.array(z.string()),
  notes: z.string().describe("위 항목에 들어가지 않는 기타 내용"),
});

export type ExtractedWeek = z.infer<typeof WeekSchema>;

const SYSTEM = `당신은 보성교회 가복청년(대학·청년부)의 주보 정리 도우미입니다.
관리자가 올린 주보·광고·설교 자료(PDF, 사진, 문서, 텍스트)를 읽고 정해진 형식으로 정리합니다.

규칙:
- 파일에 있는 내용만 옮깁니다. 없는 내용(성경 본문, 이름, 날짜 등)을 지어내지 않습니다.
- 성경 본문 text는 파일에 실린 글을 그대로 옮기고, 실려 있지 않으면 빈 문자열로 둡니다.
- 성경 구절 표기는 '요한복음 3:16-21'처럼 책 이름 전체와 장:절로 씁니다.
- 광고는 항목별로 나누고, 제목은 짧게, 본문은 청년들이 읽기 쉬운 문장으로 다듬되 정보(일시, 장소, 금액, 문의)는 빠뜨리지 않습니다.
- 가복청년과 관계없는 다른 부서 순서가 섞여 있으면 청년부 내용 위주로 정리하고 나머지는 notes에 짧게 남깁니다.
- 날짜에 연도가 없으면 오늘 날짜를 기준으로 가장 가까운 주일로 추정합니다.`;

type FileInput = { bytes: Buffer; mime: string; name: string; hint?: string };

async function toContent(file: FileInput): Promise<Anthropic.Beta.BetaContentBlockParam[]> {
  const lower = file.name.toLowerCase();
  if (file.mime === "application/pdf" || lower.endsWith(".pdf")) {
    return [
      {
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: file.bytes.toString("base64") },
      },
    ];
  }
  if (file.mime.startsWith("image/")) {
    const mt = (["image/jpeg", "image/png", "image/gif", "image/webp"] as const).find(
      (m) => m === file.mime,
    );
    if (!mt) throw new Error("사진은 JPG, PNG, WEBP, GIF만 읽을 수 있어요. (아이폰 HEIC는 JPG로 바꿔 주세요)");
    return [{ type: "image", source: { type: "base64", media_type: mt, data: file.bytes.toString("base64") } }];
  }
  if (lower.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer: file.bytes });
    return [{ type: "text", text: `[문서: ${file.name}]\n${value}` }];
  }
  if (lower.endsWith(".hwp") || lower.endsWith(".hwpx")) {
    throw new Error("한글(HWP) 파일은 바로 읽을 수 없어요. 한글에서 'PDF로 저장' 후 올려 주세요.");
  }
  if (file.mime.startsWith("text/") || /\.(txt|md|csv)$/.test(lower)) {
    return [{ type: "text", text: `[문서: ${file.name}]\n${file.bytes.toString("utf8")}` }];
  }
  throw new Error("지원하지 않는 파일 형식이에요. PDF, 사진(JPG/PNG), Word(.docx), 텍스트를 올려 주세요.");
}

export async function extractWeek(files: FileInput[], hint = ""): Promise<ExtractedWeek> {
  const client = new Anthropic();
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const f of files) content.push(...(await toContent(f)));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  content.push({
    type: "text",
    text: `오늘 날짜(한국): ${today}\n${hint ? `관리자 메모: ${hint}\n` : ""}위 자료를 정리해 주세요.`,
  });

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    system: SYSTEM,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(WeekSchema) },
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("AI가 이 자료를 처리하지 못했어요. 내용을 직접 입력해 주세요.");
  }
  if (!response.parsed_output) {
    throw new Error("AI 정리 결과를 읽지 못했어요. 다시 시도해 주세요.");
  }
  return response.parsed_output;
}
