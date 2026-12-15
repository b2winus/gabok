import Link from "next/link";
import { notFound } from "next/navigation";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { isDate, todayKST } from "@/lib/calendar";
import { isNewsCategory, type CalendarEvent } from "@/lib/types";
import EventForm from "./EventForm";

/** 소식·캘린더에서 바로 공지·일정 올리기·고치기 (임원급 이상) */
export default async function EventPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireGrade("officer");
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : undefined;
  let ev: CalendarEvent | null = null;
  if (id) {
    const { data } = await createAdminClient().from("events").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    ev = data as CalendarEvent;
  }
  const back = sp.from === "news" ? "news" : "calendar";
  // 소식에서 새로 쓸 때는 날짜를 비워 둠 (넣으면 캘린더에도 나옴)
  const date = isDate(sp.date) ? sp.date : back === "news" ? "" : todayKST();
  const cat = isNewsCategory(sp.c) ? sp.c : "youth";
  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold">{ev ? "고치기" : back === "news" ? "새 공지·소식" : "새 일정"}</h1>
        <Link
          href={back === "calendar" && (ev?.start_date ?? date) ? `/calendar?view=day&date=${ev?.start_date ?? date}` : `/news?c=${ev?.category ?? cat}`}
          className="text-sm text-muted"
        >
          {back === "calendar" ? "캘린더로" : "소식으로"}
        </Link>
      </div>
      <EventForm
        id={ev?.id}
        back={back}
        initial={{
          category: ev?.category ?? cat,
          title: ev?.title ?? "",
          summary: ev?.summary ?? "",
          body: ev?.body ?? "",
          contact: ev?.contact ?? "",
          tags: (ev?.tags ?? []).join(", "),
          start_date: ev?.start_date ?? date,
          end_date: ev?.end_date ?? "",
          time: ev?.time ?? "",
          place: ev?.place ?? "",
          address: ev?.address ?? "",
          images: ev?.images ?? [],
        }}
      />
    </div>
  );
}
