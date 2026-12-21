import type { Announcement, AnnouncementLink } from "@/lib/types";

/**
 * 같은·비슷한 공지 찾기.
 * 교회 주보와 가복청년 자료에 같은 광고가 겹쳐 실리고, 몇 주씩 이어서 실리기도 해서
 * - 한 주보 안에서 겹치는 공지는 하나로 합치고 (mergeDuplicates)
 * - 앞서 게시된 주보에 같은 공지가 있으면 "같음" 또는 "업데이트"로 이어 둠 (linkToPrior)
 */

const norm = (s: string) =>
  (s ?? "")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, "")
    .trim();

function bigrams(s: string) {
  const out = new Map<string, number>();
  for (let i = 0; i < s.length - 1; i++) {
    const g = s.slice(i, i + 2);
    out.set(g, (out.get(g) ?? 0) + 1);
  }
  return out;
}

/** 두 글의 비슷한 정도 0~1 (글자 두 개씩 묶어 겹치는 비율) */
export function similarity(a: string, b: string) {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.length < 2 || y.length < 2) return 0;
  const A = bigrams(x);
  const B = bigrams(y);
  let both = 0;
  for (const [g, n] of A) both += Math.min(n, B.get(g) ?? 0);
  return (2 * both) / (x.length - 1 + (y.length - 1));
}

/** 같은 공지(같은 행사·안내)로 볼지 */
export function isSameNotice(a: Announcement, b: Announcement) {
  const t = similarity(a.title, b.title);
  const text = (x: Announcement) => [x.title, x.summary, x.body].join(" ");
  const all = similarity(text(a), text(b));
  // 날짜가 둘 다 있는데 다르면 제목이 거의 같아야 (매주 하는 모임과 날짜만 바뀐 같은 행사 구분)
  if (a.start_date && b.start_date && a.start_date !== b.start_date) return t >= 0.85;
  if (t >= 0.7) return true;
  if (t >= 0.45 && (all >= 0.55 || (!!a.start_date && a.start_date === b.start_date))) return true;
  return all >= 0.8;
}

const FIELDS: { key: keyof Announcement; label: string }[] = [
  { key: "title", label: "제목" },
  { key: "when", label: "일시" },
  { key: "start_date", label: "날짜" },
  { key: "end_date", label: "날짜" },
  { key: "time", label: "시각" },
  { key: "place", label: "장소" },
  { key: "contact", label: "문의" },
  { key: "summary", label: "내용" },
  { key: "body", label: "내용" },
];

/** 바뀐 항목 이름 (없으면 빈 배열) */
export function changedFields(prev: Announcement, next: Announcement) {
  const out = new Set<string>();
  for (const f of FIELDS) {
    const a = String(prev[f.key] ?? "");
    const b = String(next[f.key] ?? "");
    if (norm(a) === norm(b)) continue;
    // 긴 글은 조금 다르게 옮겨 적은 정도면 같은 것으로
    if ((f.key === "body" || f.key === "summary") && similarity(a, b) >= 0.92) continue;
    out.add(f.label);
  }
  return [...out];
}

/** 빈 칸은 채우고, 긴 쪽 글을 남기며 둘을 합침 */
export function mergeTwo(a: Announcement, b: Announcement): Announcement {
  const longer = (x: string, y: string) => ((y ?? "").trim().length > (x ?? "").trim().length ? y : x);
  return {
    ...a,
    title: a.title || b.title,
    summary: longer(a.summary, b.summary),
    body: longer(a.body, b.body),
    when: a.when || b.when,
    start_date: a.start_date || b.start_date,
    end_date: a.end_date || b.end_date,
    time: a.time || b.time,
    place: a.place || b.place,
    address: a.address || b.address,
    contact: a.contact || b.contact,
    tags: [...new Set([...(a.tags ?? []), ...(b.tags ?? [])])].slice(0, 8),
    // 가복청년 공지가 교회 소식과 겹치면 가복청년 쪽으로
    category: a.category === "youth" || b.category === "youth" ? "youth" : a.category,
  };
}

/** 한 주보 안에서 겹친 공지를 하나로 */
export function mergeDuplicates(list: Announcement[]) {
  const out: Announcement[] = [];
  for (const a of list) {
    const i = out.findIndex((x) => isSameNotice(x, a));
    if (i >= 0) out[i] = mergeTwo(out[i], a);
    else out.push(a);
  }
  return out;
}

export type PriorWeek = { id: string; service_date: string | null; announcements: Announcement[] };

/**
 * 앞서 게시된 주보(최근 것부터)와 비교해 공지마다 link 를 달아 줌.
 * 관리자가 "새 공지로 보기"를 누른 공지(link.off)는 건드리지 않음.
 */
export function linkToPrior(list: Announcement[], prior: PriorWeek[]): Announcement[] {
  return list.map((a) => {
    if (a.link?.off) return a;
    for (const w of prior) {
      const index = w.announcements.findIndex((p) => isSameNotice(p, a));
      if (index < 0) continue;
      const changes = changedFields(w.announcements[index], a);
      const link: AnnouncementLink = {
        status: changes.length ? "updated" : "same",
        week_id: w.id,
        index,
        date: w.service_date ?? "",
        changes,
      };
      return { ...a, link };
    }
    const rest = { ...a };
    delete rest.link;
    return rest;
  });
}

/** 더 새 주보가 이어받아서 소식 목록에서 숨길 공지: "주보id:번호" */
export function supersededKeys(weeks: { announcements: Announcement[] }[]) {
  const out = new Set<string>();
  for (const w of weeks) for (const a of w.announcements) if (a.link && !a.link.off) out.add(`${a.link.week_id}:${a.link.index}`);
  return out;
}
