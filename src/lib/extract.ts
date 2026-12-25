import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import mammoth from "mammoth";

export const WeekSchema = z.object({
  service_date: z.string().describe("예배 날짜 YYYY-MM-DD. 모르면 빈 문자열"),
  service_type: z
    .enum(["sunday", "gathering", "special"])
    .describe("sunday=11시 주일예배(본예배, 청년·장년 함께) 주보, gathering=1시 20분 가복청년 전체모임 자료, special=주일이 아닌 날(성탄절, 송구영신, 고난주간 등) 드리는 특별예배"),
  service_time: z.string().describe("특별예배 시각 HH:MM(24시간). 주일예배·전체모임이거나 모르면 빈 문자열"),
  praise: z
    .object({
      included: z.boolean().describe("자료에 오후예배(청년찬양예배 포함) 내용이 있으면 true"),
      kind: z
        .enum(["afternoon", "praise"])
        .describe("praise=청년찬양예배(홀수달 넷째 주일 1시 20분), afternoon=그 밖의 오후예배"),
      date: z.string().describe("오후예배 날짜 YYYY-MM-DD. 없으면 빈 문자열"),
      time: z.string().describe("오후예배 시각 HH:MM(24시간). 청년찬양예배는 13:20. 모르면 빈 문자열"),
      title: z.string().describe("오후예배 설교·주제 제목. 없으면 빈 문자열"),
      preacher: z.string(),
      passages: z.array(z.object({ reference: z.string(), text: z.string() })),
      worship_order: z.array(z.object({ item: z.string(), detail: z.string(), person: z.string() })),
      notes: z.string(),
    })
    .describe("오후예배 순서·말씀. 내용이 없으면 included=false, 나머지는 비움"),
  duties: z
    .array(
      z.object({
        role: z.string().describe("봉사 이름. 대표기도, 안내위원, 헌금위원, 설거지봉사 등 자료에 쓰인 대로"),
        names: z.string().describe("맡은 사람 이름들. 여러 명이면 쉼표로"),
        when: z.enum(["this", "next"]).describe("this=이번 주일, next=다음 주일"),
      }),
    )
    .describe("봉사자 명단 (대표기도, 안내위원, 헌금위원, 설거지봉사 등). 이번 주와 다음 주가 함께 있으면 모두"),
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
    questions: z.array(z.string()).describe("소그룹 나눔 질문. 번호 없이 질문 하나씩"),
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
      category: z
        .enum(["youth", "church", "migrant", "goel"])
        .describe("youth=가복청년(청년부) 공지, church=보성교회 전체 소식, migrant=이주민 사역부, goel=고엘뱅크"),
      title: z.string(),
      summary: z.string().describe("목록에 보일 한 줄 요약 (40자 이내)"),
      body: z.string(),
      when: z.string().describe("일시·기한. 없으면 빈 문자열"),
      start_date: z.string().describe("행사·마감의 날짜 YYYY-MM-DD. 날짜가 없으면 빈 문자열"),
      end_date: z.string().describe("여러 날 행사의 마지막 날 YYYY-MM-DD. 하루면 빈 문자열"),
      time: z.string().describe("시작 시각 24시간 HH:MM. 없으면 빈 문자열"),
      place: z.string().describe("장소 이름. 없으면 빈 문자열"),
      address: z.string().describe("지도 검색용 주소. 자료에 있거나 교회 안 장소일 때만. 없으면 빈 문자열"),
      contact: z.string().describe("문의처. 없으면 빈 문자열"),
      tags: z.array(z.string()).describe("검색용 태그 2~4개, # 없이 짧은 명사. 예: 수련회, 봉사, 모집, 헌금, 성탄"),
    }),
  ),
  prayer_requests: z.array(z.string()),
  notes: z.string().describe("위 항목에 들어가지 않는 기타 내용"),
});

export type ExtractedWeek = z.infer<typeof WeekSchema>;

export const SYSTEM = `당신은 보성교회 가복청년(대학·청년부)의 주보 정리 도우미입니다.
관리자가 올린 주보·광고·설교 자료(PDF, 사진, 문서, 텍스트)를 읽고 정해진 형식으로 정리합니다.

규칙:
- 파일에 있는 내용만 옮깁니다. 없는 내용(성경 본문, 이름, 날짜 등)을 지어내지 않습니다.
- 성경 본문 text는 파일에 실린 글을 그대로 옮기고, 실려 있지 않으면 빈 문자열로 둡니다.
- 설교 슬라이드(PDF)가 오면 슬라이드에 실린 설교 본문(성경 구절)을 빠짐없이 이어 붙여 passages.text에 옮기고, 소그룹 나눔 질문은 sermon.questions에 하나씩 넣습니다. 슬라이드에서 같은 구절이 여러 장에 걸쳐 나뉘어 있으면 하나로 합칩니다.
- 성경 구절 표기는 '요한복음 3:16-21'처럼 책 이름 전체와 장:절로 씁니다.
- 광고는 항목별로 나누고, 제목은 짧게, 본문은 청년들이 읽기 쉬운 문장으로 다듬되 정보(일시, 장소, 금액, 문의)는 빠뜨리지 않습니다.
- 광고마다 한 줄 요약(summary, 40자 이내)과 검색용 태그(tags, 2~4개, # 없는 짧은 명사)를 붙입니다. 같은 종류 행사에는 매번 같은 태그를 씁니다(예: 수련회, 봉사, 모집, 헌금, 성탄, 새가족, 기도회).
- 광고에 날짜가 있으면 start_date(YYYY-MM-DD), 여러 날이면 end_date, 시각이 있으면 time(HH:MM, 24시간)을 채웁니다. '~까지' 마감은 그 날짜를 start_date로 씁니다. 연도가 없으면 오늘 이후 가장 가까운 날짜로 정합니다.
- 장소가 있으면 place에 적습니다. 교회 안 장소(본당, 교육관, 친교실, 청년부실 등)면 address는 '서울 용산구 장문로 68-12 보성교회'로 씁니다. 다른 곳은 자료에 주소가 있을 때만 address를 채우고 주소를 지어내지 않습니다.
- 광고·소식은 category로 나눕니다: 청년부(가복청년) 공지는 youth, 교회 전체 소식은 church, 이주민 사역부 소식은 migrant, 고엘뱅크 소식·업데이트는 goel.
- 가복청년과 관계없는 다른 부서 예배 순서가 섞여 있으면 청년부 내용 위주로 정리하고 나머지는 notes에 짧게 남깁니다.
- 날짜에 연도가 없으면 오늘 날짜를 기준으로 가장 가까운 주일로 추정합니다.
- 예배는 세 가지입니다. ① 11시 주일예배(본예배, 가복청년과 장년이 함께) ② 1시 20분 가복청년 전체모임 ③ 홀수달 넷째 주 1시 20분 청년찬양예배(오후예배, 청년과 장년이 함께).
- 자료가 11시 주일예배 주보면 service_type은 sunday, 가복청년 전체모임 자료면 gathering입니다. 성탄절·송구영신·고난주간처럼 주일이 아닌 날 드리는 특별예배 자료면 special로 하고, 그 예배 날짜를 service_date에, 시각을 service_time에 씁니다. 관리자 메모에 종류가 적혀 있으면 그대로 따릅니다.
- 특별예배(special)는 '가장 가까운 주일'로 날짜를 옮기지 말고 자료에 적힌 그 날짜를 그대로 씁니다.
- 주일예배 주보에는 보통 오후예배 순서·말씀도 함께 실립니다. '오후예배', '청년찬양예배', '찬양예배', 오후 시각(예: 오후 2시, 1시 20분)이 붙은 예배 순서·설교·본문이 보이면 반드시 praise로 옮깁니다. 오후예배 부분은 worship_order·sermon에 섞지 말고 praise에 따로 옮기고 praise.included를 true로 합니다. 청년찬양예배면 kind=praise(시각 13:20), 다른 오후예배면 kind=afternoon입니다.
- 대표기도·안내위원·헌금위원·설거지봉사 등 봉사자 명단은 duties에 넣습니다. 이번 주 담당은 when=this, '다음 주일'·'다음 주' 담당은 when=next로 둡니다. 다음 주일 대표기도자도 빠뜨리지 않습니다.`;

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

  // 기본은 저렴한 Haiku(업로드 1번에 약 2원). AI_MODEL 환경변수로 바꿀 수 있음.
  const model = process.env.AI_MODEL || "claude-haiku-5-5";
  // 거절 시 다른 모델로 넘기는 서버 측 fallback은 Opus/Sonnet/Fable 에서만 지원
  const fallback = /opus|sonnet|fable/.test(model)
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};
  const response = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    system: SYSTEM,
    ...fallback,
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

export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;

/** claude.ai 등에 붙여넣을 요청문 (API 키 없이 무료로 쓰는 방법) */
export function manualPrompt() {
  const example = {
    service_date: "2027-01-03",
    service_type: "sunday",
    service_time: "",
    praise: { included: true, kind: "afternoon", date: "2027-01-03", time: "14:00", title: "오후예배 설교 제목", preacher: "", passages: [], worship_order: [], notes: "" },
    duties: [
      { role: "대표기도", names: "홍길동", when: "this" },
      { role: "대표기도", names: "김철수", when: "next" },
      { role: "안내위원", names: "이영희, 박민수", when: "this" },
      { role: "헌금위원", names: "최지은", when: "this" },
      { role: "설거지봉사", names: "3가족", when: "this" },
    ],
    title: "2027년 1월 3일 주일예배",
    sermon: {
      title: "설교 제목",
      preacher: "설교자",
      passages: [{ reference: "요한복음 3:16-21", text: "파일에 실린 본문 (없으면 빈 문자열)" }],
      summary: "",
      questions: ["소그룹 나눔 질문 1", "소그룹 나눔 질문 2"],
    },
    worship_order: [{ item: "찬양", detail: "곡명", person: "찬양팀" }],
    announcements: [
      { category: "youth", title: "광고 제목", summary: "한 줄 요약", body: "내용", when: "1/9(토)~1/11(월)", start_date: "2027-01-09", end_date: "2027-01-11", time: "14:00", place: "양평 OO수양관", address: "", contact: "문의", tags: ["수련회", "모집"] },
      { category: "church", title: "교회 소식", summary: "", body: "", when: "", start_date: "", end_date: "", time: "", place: "", address: "", contact: "", tags: [] },
    ],
    prayer_requests: ["기도제목"],
    notes: "",
  };
  return `${SYSTEM}

첨부한 주보 자료를 위 규칙대로 정리해서, 아래와 같은 모양의 JSON 하나만 코드블록으로 답해 주세요.
값이 없으면 빈 문자열("")이나 빈 목록([])으로 두고, 키 이름은 바꾸지 마세요.
category 는 youth(가복청년 공지), church(보성교회 소식), migrant(이주민 사역부), goel(고엘뱅크) 중 하나입니다.
service_type 은 sunday(11시 주일예배), gathering(1시 20분 가복청년 전체모임), special(주일이 아닌 날 드리는 특별예배: 성탄절·송구영신 등) 중 하나입니다. special이면 service_date에 그 예배 날짜를, service_time에 시각(HH:MM)을 씁니다. 오후예배 내용이 있으면 praise에 넣고 included를 true로, 청년찬양예배면 kind를 praise로, 다른 오후예배면 afternoon으로 합니다. 없으면 included를 false로 두세요.
대표기도·안내위원·헌금위원·설거지봉사 명단은 duties에 넣고, 다음 주일 담당은 when을 next로 합니다.

${JSON.stringify(example, null, 2)}`;
}

/** 붙여넣은 글에서 JSON을 찾아 검사 */
export function parsePasted(text: string): ExtractedWeek {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  let raw = fenced ? fenced[1] : text;
  const a = raw.indexOf("{");
  const b = raw.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("붙여넣은 내용에서 JSON을 찾지 못했어요.");
  raw = raw.slice(a, b + 1);
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    throw new Error("JSON 모양이 깨져 있어요. AI 답변의 코드블록 전체를 복사해 주세요.");
  }
  const o = (obj ?? {}) as Record<string, unknown>;
  const sermon = (o.sermon ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const rec = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
  const pr = rec(o.praise);
  return {
    service_date: str(o.service_date),
    service_type: o.service_type === "gathering" ? "gathering" : o.service_type === "special" ? "special" : "sunday",
    service_time: o.service_type === "special" && typeof o.service_time === "string" && /^\d{2}:\d{2}$/.test(o.service_time.trim()) ? o.service_time.trim() : "",
    praise: {
      // included 를 빠뜨리거나 false 로 둬도 내용이 있으면 오후예배로 살림
      included:
        pr.included === true ||
        pr.included === "true" ||
        [pr.title, pr.preacher, pr.notes].some((v) => typeof v === "string" && v.trim() !== "") ||
        arr(pr.passages).length > 0 ||
        arr(pr.worship_order).length > 0,
      kind: pr.kind === "afternoon" ? "afternoon" : "praise",
      date: str(pr.date),
      time: str(pr.time),
      title: str(pr.title),
      preacher: str(pr.preacher),
      passages: arr(pr.passages).map((p) => ({ reference: str(rec(p).reference), text: str(rec(p).text) })),
      worship_order: arr(pr.worship_order).map((w) => ({ item: str(rec(w).item), detail: str(rec(w).detail), person: str(rec(w).person) })),
      notes: str(pr.notes),
    },
    duties: arr(o.duties)
      .map((d) => ({ role: str(rec(d).role), names: str(rec(d).names), when: rec(d).when === "next" ? ("next" as const) : ("this" as const) }))
      .filter((d) => d.role || d.names),
    title: str(o.title),
    sermon: {
      title: str(sermon.title),
      preacher: str(sermon.preacher),
      passages: arr(sermon.passages).map((p) => ({ reference: str(rec(p).reference), text: str(rec(p).text) })),
      summary: str(sermon.summary),
      questions: arr(sermon.questions).map(str).filter(Boolean),
    },
    worship_order: arr(o.worship_order).map((w) => ({
      item: str(rec(w).item),
      detail: str(rec(w).detail),
      person: str(rec(w).person),
    })),
    announcements: arr(o.announcements).map((x) => ({
      category: (["youth", "church", "migrant", "goel"] as const).find((c) => c === rec(x).category) ?? "youth",
      title: str(rec(x).title),
      summary: str(rec(x).summary),
      start_date: str(rec(x).start_date),
      end_date: str(rec(x).end_date),
      time: str(rec(x).time),
      place: str(rec(x).place),
      address: str(rec(x).address),
      tags: arr(rec(x).tags).map(str).map((t) => t.replace(/^#/, "").trim()).filter(Boolean),
      body: str(rec(x).body),
      when: str(rec(x).when),
      contact: str(rec(x).contact),
    })),
    prayer_requests: arr(o.prayer_requests).map(str).filter(Boolean),
    notes: str(o.notes),
  };
}

/** 설교 슬라이드만 붙여넣기 할 때 쓰는 요청문 */
export function manualSermonPrompt() {
  return `${SYSTEM}

첨부한 설교 슬라이드에서 설교 제목, 설교자, 설교 본문(성경 구절과 내용 전체), 요약, 소그룹 나눔 질문을 뽑아
아래 모양의 JSON 하나만 코드블록으로 답해 주세요. 없는 값은 빈 문자열이나 빈 목록으로 둡니다.

${JSON.stringify(
    {
      sermon: {
        title: "설교 제목",
        preacher: "설교자",
        passages: [{ reference: "요한복음 3:16-21", text: "본문 전체" }],
        summary: "",
        questions: ["소그룹 나눔 질문 1", "소그룹 나눔 질문 2"],
      },
    },
    null,
    2,
  )}`;
}
