import { createAdminClient } from "@/lib/supabase/server";
import type { ExtractedWeek } from "@/lib/extract";
import { linkToPrior, mergeDuplicates, type PriorWeek } from "@/lib/dedupe";
import { normalizeWeek, type Announcement } from "@/lib/types";

/** 비교할 앞선 게시 주보: 이 주보 날짜까지 5주 안 (같은 날 다른 예배 포함), 최근 것부터 */
export async function priorWeeks(serviceDate: string | null, excludeId?: string): Promise<PriorWeek[]> {
  const day = serviceDate && /^\d{4}-\d{2}-\d{2}$/.test(serviceDate) ? serviceDate : new Date().toISOString().slice(0, 10);
  const from = new Date(new Date(day + "T00:00:00Z").getTime() - 35 * 86400000).toISOString().slice(0, 10);
  let q = createAdminClient()
    .from("weeks")
    .select("*")
    .eq("status", "published")
    .gte("service_date", from)
    .lte("service_date", day)
    .order("service_date", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(12);
  if (excludeId) q = q.neq("id", excludeId);
  const { data } = await q;
  return (data ?? []).map((r) => {
    const w = normalizeWeek(r);
    return { id: w.id, service_date: w.service_date, announcements: w.announcements };
  });
}

/** 공지를 앞선 주보와 이어 붙임 (실패해도 공지는 그대로) */
export async function linkAnnouncements(list: Announcement[], serviceDate: string | null, excludeId?: string) {
  try {
    return linkToPrior(list, await priorWeeks(serviceDate, excludeId));
  } catch {
    return list;
  }
}

/** 특별예배용 DB 변경(v0.18)을 아직 안 했을 때 알아보기 쉬운 안내로 */
export function specialSchemaHint(message: string) {
  return /service_type_check|service_time/.test(message)
    ? "특별예배를 저장하려면 Supabase SQL 편집기에서 supabase/schema.sql 의 v0.18 부분을 한 번 실행해 주세요. (" + message + ")"
    : message;
}

export async function insertDraftWeek(
  week: ExtractedWeek,
  userId: string,
  source?: { paths: string[]; names: string[] },
) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(week.service_date) ? week.service_date : null;
  const announcements = await linkAnnouncements(mergeDuplicates(week.announcements as Announcement[]), date);
  const { data, error } = await createAdminClient()
    .from("weeks")
    .insert({
      service_date: /^\d{4}-\d{2}-\d{2}$/.test(week.service_date) ? week.service_date : null,
      service_type: week.service_type,
      // 특별예배 시각 열(v0.18)은 특별예배일 때만 씀
      ...(week.service_type === "special" ? { service_time: /^\d{2}:\d{2}$/.test(week.service_time) ? week.service_time : "" } : {}),
      praise:
        week.praise.included ||
        !!(week.praise.title || week.praise.preacher || week.praise.notes) ||
        week.praise.passages.length > 0 ||
        week.praise.worship_order.length > 0
        ? {
            kind: week.praise.kind,
            date: /^\d{4}-\d{2}-\d{2}$/.test(week.praise.date) ? week.praise.date : "",
            time: /^\d{2}:\d{2}$/.test(week.praise.time) ? week.praise.time : week.praise.kind === "praise" ? "13:20" : "",
            title: week.praise.title,
            preacher: week.praise.preacher,
            passages: week.praise.passages,
            worship_order: week.praise.worship_order,
            notes: week.praise.notes,
          }
        : null,
      duties: week.duties,
      title: week.title,
      sermon: week.sermon,
      worship_order: week.worship_order,
      announcements,
      prayer_requests: week.prayer_requests,
      notes: week.notes,
      status: "draft",
      source_path: source?.paths.join("\n") || null,
      source_name: source?.names.join(", ") || null,
      created_by: userId,
    })
    .select("id")
    .single();
  if (error) throw new Error(specialSchemaHint(error.message));
  return data.id as string;
}
