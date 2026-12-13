export type WorshipItem = { item: string; detail: string; person: string };
export type Passage = { reference: string; text: string };
export type Sermon = {
  title: string;
  preacher: string;
  passages: Passage[];
  summary: string;
};
export type Announcement = { title: string; body: string; when: string; contact: string };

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
  approved: boolean;
  created_at: string;
};

export const emptySermon: Sermon = { title: "", preacher: "", passages: [], summary: "" };

export function normalizeWeek(row: Record<string, unknown>): Week {
  const w = row as unknown as Week;
  return {
    ...w,
    sermon: { ...emptySermon, ...(w.sermon ?? {}), passages: w.sermon?.passages ?? [] },
    worship_order: w.worship_order ?? [],
    announcements: w.announcements ?? [],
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
