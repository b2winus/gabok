import { createAdminClient } from "@/lib/supabase/server";
import type { ExtractedWeek } from "@/lib/extract";

export async function insertDraftWeek(
  week: ExtractedWeek,
  userId: string,
  source?: { paths: string[]; names: string[] },
) {
  const { data, error } = await createAdminClient()
    .from("weeks")
    .insert({
      service_date: /^\d{4}-\d{2}-\d{2}$/.test(week.service_date) ? week.service_date : null,
      service_type: week.service_type,
      praise: week.praise.included
        ? {
            date: /^\d{4}-\d{2}-\d{2}$/.test(week.praise.date) ? week.praise.date : "",
            title: week.praise.title,
            preacher: week.praise.preacher,
            passages: week.praise.passages,
            worship_order: week.praise.worship_order,
            notes: week.praise.notes,
          }
        : null,
      title: week.title,
      sermon: week.sermon,
      worship_order: week.worship_order,
      announcements: week.announcements,
      prayer_requests: week.prayer_requests,
      notes: week.notes,
      status: "draft",
      source_path: source?.paths.join("\n") || null,
      source_name: source?.names.join(", ") || null,
      created_by: userId,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}
