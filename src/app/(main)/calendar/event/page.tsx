import Link from "next/link";
import { notFound } from "next/navigation";
import { requireGrade } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { isDate, todayKST } from "@/lib/calendar";
import type { CalendarEvent } from "@/lib/types";
import EventForm from "./EventForm";

/** 캘린더에서 바로 일정 올리기·고치기 (임원급 이상) */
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
  const date = isDate(sp.date) ? sp.date : todayKST();
  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold">{ev ? "일정 고치기" : "새 일정"}</h1>
        <Link href={`/calendar?view=day&date=${ev?.start_date ?? date}`} className="text-sm text-muted">캘린더로</Link>
      </div>
      <EventForm
        id={ev?.id}
        initial={{
          category: ev?.category ?? "youth",
          title: ev?.title ?? "",
          body: ev?.body ?? "",
          start_date: ev?.start_date ?? date,
          end_date: ev?.end_date ?? "",
          time: ev?.time ?? "",
          place: ev?.place ?? "",
          address: ev?.address ?? "",
        }}
      />
    </div>
  );
}
