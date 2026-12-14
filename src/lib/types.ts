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
};

export const NEWS_CATEGORIES: { value: NewsCategory; label: string; icon: string }[] = [
  { value: "youth", label: "가복청년 공지", icon: "📣" },
  { value: "church", label: "보성교회 소식", icon: "⛪" },
  { value: "migrant", label: "이주민 사역부", icon: "🌏" },
  { value: "goel", label: "고엘뱅크", icon: "🤝" },
];

export const isNewsCategory = (v: unknown): v is NewsCategory =>
  NEWS_CATEGORIES.some((c) => c.value === v);

export type Week = {
  id: string;
  service_date: string | null;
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

/** 회원 등급: 관리자 > 임원 > 리더 > 청년 > 새가족 */
export type Grade = "admin" | "officer" | "leader" | "youth" | "newcomer";
export const GRADES: { value: Grade; label: string }[] = [
  { value: "admin", label: "관리자" },
  { value: "officer", label: "임원" },
  { value: "leader", label: "리더" },
  { value: "youth", label: "청년" },
  { value: "newcomer", label: "새가족" },
];
const RANK: Record<Grade, number> = { newcomer: 0, youth: 1, leader: 2, officer: 3, admin: 4 };
/** 이 회원의 등급 (예전 데이터는 role로 보정) */
export const gradeOf = (p: Pick<Profile, "role" | "grade">): Grade => (p.role === "admin" ? "admin" : (p.grade ?? "newcomer"));
export const atLeast = (p: Pick<Profile, "role" | "grade">, g: Grade) => RANK[gradeOf(p)] >= RANK[g];

export type Family = { id: string; name: string; leader_id: string | null; sort: number };
export type OfficerNotice = { id: string; title: string; body: string; author_id: string | null; pinned: boolean; created_at: string };

export const emptySermon: Sermon = { title: "", preacher: "", passages: [], summary: "", questions: [] };

export function normalizeWeek(row: Record<string, unknown>): Week {
  const w = row as unknown as Week;
  return {
    ...w,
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
