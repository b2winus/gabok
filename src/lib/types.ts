export type WorshipItem = { item: string; detail: string; person: string };
export type Passage = { reference: string; text: string };
export type Sermon = {
  title: string;
  preacher: string;
  passages: Passage[];
  summary: string;
  questions: string[];
};
export type NewsCategory = "church" | "youth" | "migrant" | "goel";
export type Announcement = {
  category: NewsCategory;
  title: string;
  summary: string;
  body: string;
  when: string;
  /** 캘린더용 시작일 YYYY-MM-DD (없으면 캘린더에 안 나옴) */
  start_date: string;
  /** 여러 날 행사의 마지막 날 YYYY-MM-DD */
  end_date: string;
  /** 시작 시각 HH:MM */
  time: string;
  /** 장소 이름 (예: 교육관, 양평 OO수양관) */
  place: string;
  /** 지도 검색용 주소 (모르면 빈 문자열) */
  address: string;
  contact: string;
  tags: string[];
  /** 첨부 사진 공개 주소 (직접 올린 소식만) */
  images?: string[];
  /** 앞서 게시된 주보에 같은 공지가 있을 때 */
  link?: AnnouncementLink;
};

/**
 * 같은 공지가 이전 주보에도 있었는지.
 * same: 내용이 같음 (주보에서는 접어 두고 소식에서는 하나만), updated: 바뀐 것이 있음 (업데이트 표시).
 * off: 관리자가 "새 공지로 보기"를 골라 비교하지 않음
 */
export type AnnouncementLink = {
  status: "same" | "updated";
  week_id: string;
  index: number;
  date: string;
  changes: string[];
  off?: boolean;
};

/** 소식·캘린더에서 직접 올린 공지·일정 (events 표). 날짜가 있으면 캘린더에도 나옴 */
export type CalendarEvent = {
  id: string;
  category: NewsCategory;
  title: string;
  summary: string;
  body: string;
  contact: string;
  tags: string[];
  created_at: string;
  start_date: string | null;
  end_date: string | null;
  time: string;
  place: string;
  address: string;
  images?: string[];
  author_id: string | null;
};

export const NEWS_CATEGORIES: { value: NewsCategory; label: string; icon: string }[] = [
  { value: "youth", label: "가복청년 공지", icon: "📣" },
  { value: "church", label: "보성교회 소식", icon: "⛪" },
  { value: "migrant", label: "이주민 사역부", icon: "🌏" },
  { value: "goel", label: "고엘뱅크", icon: "🤝" },
];

export const isNewsCategory = (v: unknown): v is NewsCategory =>
  NEWS_CATEGORIES.some((c) => c.value === v);

/**
 * 예배 종류. 주보 하나는 셋 중 하나: 11시 주일예배(본예배), 1시 20분 가복청년 전체모임,
 * 또는 주중(주일이 아닌 날)에 따로 드리는 특별예배 (성탄절·송구영신·고난주간 등, 시각은 주보마다 service_time)
 */
export type ServiceType = "sunday" | "gathering" | "special";
export const SERVICE_TYPES: { value: ServiceType; label: string; time: string; icon: string }[] = [
  { value: "sunday", label: "주일예배", time: "11:00", icon: "⛪" },
  { value: "gathering", label: "가복청년 전체모임", time: "13:20", icon: "🌱" },
  { value: "special", label: "특별예배", time: "", icon: "✨" },
];
export const isServiceType = (v: unknown): v is ServiceType => v === "sunday" || v === "gathering" || v === "special";
/** HH:MM → "오후 7시 30분" 처럼 (한국어 관리 화면용) */
export function koTime(hhmm: string) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return "";
  const h = Number(m[1]);
  const min = Number(m[2]);
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${min ? ` ${min}분` : ""}`;
}

/**
 * 오후예배: 주일예배 주보에 보통 함께 실림.
 * kind=praise 는 홀수달 넷째 주일 1시 20분 청년찬양예배(청년·장년 함께), afternoon 은 그 밖의 오후예배
 * (DB 열 이름은 예전 그대로 praise)
 */
export type AfternoonKind = "afternoon" | "praise";
export type PraiseService = {
  kind: AfternoonKind;
  date: string;
  /** HH:MM (모르면 빈 문자열) */
  time: string;
  title: string;
  preacher: string;
  passages: Passage[];
  worship_order: WorshipItem[];
  notes: string;
};
export const PRAISE_TIME = "13:20";
/** 홀수달(1·3·5·7·9·11월) 넷째 주일인지 */
export function isPraiseSunday(date: string) {
  const d = new Date(date + "T00:00:00Z");
  return d.getUTCDay() === 0 && (d.getUTCMonth() + 1) % 2 === 1 && d.getUTCDate() >= 22 && d.getUTCDate() <= 28;
}

/** 봉사자: 대표기도, 안내위원, 헌금위원, 설거지봉사 등. when=this 이번 주, next 다음 주 */
export type Duty = { role: string; names: string; when: "this" | "next" };
export const DUTY_ROLES = ["대표기도", "안내위원", "헌금위원", "설거지봉사"];
export function normalizeDuties(v: unknown): Duty[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((d) => (d && typeof d === "object" ? (d as Record<string, unknown>) : {}))
    .map((d) => ({ role: String(d.role ?? "").trim(), names: String(d.names ?? "").trim(), when: d.when === "next" ? ("next" as const) : ("this" as const) }))
    .filter((d) => d.role || d.names);
}

export type Week = {
  id: string;
  service_date: string | null;
  service_type: ServiceType;
  /** 특별예배 시각 HH:MM (주일예배·전체모임은 정해진 시각이라 빈 문자열) */
  service_time: string;
  praise: PraiseService | null;
  duties: Duty[];
  title: string;
  sermon: Sermon;
  worship_order: WorshipItem[];
  announcements: Announcement[];
  prayer_requests: string[];
  notes: string;
  status: "draft" | "published";
  source_path: string | null;
  source_name: string | null;
  created_at: string;
  published_at: string | null;
};

export type Profile = {
  id: string;
  email: string | null;
  name: string;
  nickname: string;
  phone: string;
  birthdate: string | null;
  gender: Gender | null;
  baptism: Baptism | null;
  role: "member" | "admin";
  grade: Grade;
  family_id: string | null;
  approved: boolean;
  created_at: string;
};

/** 회원 등급: 관리자 > 교역자 = 부장 = 임원 > 리더 > 청년 = 성도 > 새가족 */
/** 교역자·부장·임원은 같은 급 */
export type Grade = "admin" | "pastor" | "director" | "officer" | "leader" | "youth" | "member" | "newcomer";
export const GRADES: { value: Grade; label: string }[] = [
  { value: "admin", label: "관리자" },
  { value: "pastor", label: "교역자" },
  { value: "director", label: "부장" },
  { value: "officer", label: "임원" },
  { value: "leader", label: "리더" },
  { value: "youth", label: "청년" },
  { value: "member", label: "성도" },
  { value: "newcomer", label: "새가족" },
];
const RANK: Record<Grade, number> = { newcomer: 0, youth: 1, member: 1, leader: 2, officer: 3, director: 3, pastor: 3, admin: 4 };
/** 이 회원의 등급 (예전 데이터는 role로 보정) */
export const gradeOf = (p: Pick<Profile, "role" | "grade">): Grade => (p.role === "admin" ? "admin" : (p.grade ?? "newcomer"));
export const atLeast = (p: Pick<Profile, "role" | "grade">, g: Grade) => RANK[gradeOf(p)] >= RANK[g];

/** 소그룹: 가족(청년) · 나눔터(성도) */
export type GroupKind = "family" | "nanum";
export type Family = { id: string; name: string; leader_id: string | null; sort: number; kind: GroupKind };
export const GROUP_LABEL: Record<GroupKind, string> = { family: "가족", nanum: "나눔터" };
export type FamilyPostKind = "meeting" | "notice";
export type FamilyPost = {
  id: string;
  family_id: string;
  kind: FamilyPostKind;
  title: string;
  body: string;
  passage: string;
  meet_date: string | null;
  place: string;
  author_id: string | null;
  created_at: string;
  updated_at: string | null;
};
export type PrayerScope = "person" | "family" | "all";
export type Prayer = {
  id: string;
  author_id: string;
  scope: PrayerScope;
  family_id: string | null;
  recipient_id: string | null;
  body: string;
  created_at: string;
  updated_at: string | null;
};
export type FamilyMessage = { id: string; family_id: string; author_id: string | null; body: string; created_at: string };
export type OfficerNotice = { id: string; title: string; body: string; author_id: string | null; pinned: boolean; created_at: string };

export const emptySermon: Sermon = { title: "", preacher: "", passages: [], summary: "", questions: [] };

/** 청년찬양예배 내용이 비어 있으면 null */
export function normalizePraise(p: unknown): PraiseService | null {
  if (!p || typeof p !== "object") return null;
  const x = p as Partial<PraiseService>;
  const out: PraiseService = {
    kind: x.kind === "afternoon" ? "afternoon" : "praise",
    date: x.date ?? "",
    time: x.time ?? (x.kind === "afternoon" ? "" : PRAISE_TIME),
    title: x.title ?? "",
    preacher: x.preacher ?? "",
    passages: Array.isArray(x.passages) ? x.passages : [],
    worship_order: Array.isArray(x.worship_order) ? x.worship_order : [],
    notes: x.notes ?? "",
  };
  const empty = !out.date && !out.title && !out.preacher && !out.passages.length && !out.worship_order.length && !out.notes;
  return empty ? null : out;
}

export function normalizeWeek(row: Record<string, unknown>): Week {
  const w = row as unknown as Week;
  return {
    ...w,
    service_type: isServiceType(w.service_type) ? w.service_type : "sunday",
    service_time: typeof w.service_time === "string" && /^\d{2}:\d{2}$/.test(w.service_time) ? w.service_time : "",
    praise: normalizePraise(w.praise),
    duties: normalizeDuties(w.duties),
    sermon: {
      ...emptySermon,
      ...(w.sermon ?? {}),
      passages: w.sermon?.passages ?? [],
      questions: w.sermon?.questions ?? [],
    },
    worship_order: w.worship_order ?? [],
    announcements: (w.announcements ?? []).map((a) => ({
      ...a,
      category: isNewsCategory(a.category) ? a.category : "youth",
      summary: a.summary ?? "",
      start_date: a.start_date ?? "",
      end_date: a.end_date ?? "",
      time: a.time ?? "",
      place: a.place ?? "",
      address: a.address ?? "",
      tags: Array.isArray(a.tags) ? a.tags : [],
    })),
    prayer_requests: w.prayer_requests ?? [],
    notes: w.notes ?? "",
  };
}

export type Gender = "male" | "female";
export type Baptism = "baptized" | "confirmed" | "infant" | "catechumen" | "none";

export const GENDERS: { value: Gender; label: string }[] = [
  { value: "male", label: "남" },
  { value: "female", label: "여" },
];

export const BAPTISMS: { value: Baptism; label: string }[] = [
  { value: "baptized", label: "세례" },
  { value: "confirmed", label: "입교" },
  { value: "infant", label: "유아세례" },
  { value: "catechumen", label: "학습" },
  { value: "none", label: "아직 안 받음" },
];

export const labelOf = <T extends string>(list: { value: T; label: string }[], v: T | null) =>
  list.find((x) => x.value === v)?.label ?? "";

/** 숫자만 받아 010-1234-5678 형태로 */
export function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
}

/** "#수련회, 봉사 모집" → ["수련회", "봉사", "모집"] */
export function parseTags(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,\s#]+/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ).slice(0, 8);
}

export const CHURCH = { name: "보성교회", address: "서울 용산구 장문로 68-12" };
