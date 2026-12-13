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
