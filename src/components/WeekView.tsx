import Fi from "@/components/Fi";
import Reactions from "@/components/Reactions";
import Link from "next/link";
import BibleRef from "@/components/BibleRef";
import ImageGallery from "@/components/ImageGallery";
import RichText from "@/components/Embeds";
import MapLink from "@/components/MapLink";
import { NEWS_CATEGORIES, type Announcement, type Week } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/format";
import { DICTS, type Dict, type Lang } from "@/lib/i18n";
import ShareButton, { OpenFromHash } from "@/components/ShareButton";
import { announcementText, weekText } from "@/lib/share";

/** 비회원에게는 기도제목 내용을 아예 보내지 않음 (개수만 남김) */
export function guestSafe(week: Week, guest: boolean): Week {
  return guest ? { ...week, prayer_requests: week.prayer_requests.map(() => "") } : week;
}

export default function WeekView({ week, t, lang, guest = false }: { week: Week; t: Dict; lang: Lang; guest?: boolean }) {
  const { sermon } = week;
  const hasSermon =
    sermon.title ||
    sermon.preacher ||
    sermon.passages.length > 0 ||
    sermon.summary;
  const questions = sermon.questions ?? [];
  const twoCol = hasSermon || questions.length > 0 || !!week.praise;
  const gathering = week.service_type === "gathering";
  const special = week.service_type === "special";
  const icon = special ? "sparkles" : gathering ? "seedling" : "church";
  const label = special ? t.service.special : gathering ? t.service.gathering : t.service.sunday;
  const note = special
    ? [t.service.specialNote, formatTime(week.service_time, lang)].filter(Boolean).join(" · ")
    : gathering ? t.service.gatheringNote : t.service.sundayNote;
  const koLabel = special ? DICTS.ko.service.special : gathering ? DICTS.ko.service.gathering : DICTS.ko.service.sunday;
  return (
    <div className="space-y-4">
      <div className="px-1 pt-2">
        <p className="label">{formatDate(week.service_date, lang) || t.week.noDate}</p>
        <p
          className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            special ? "bg-rose-50 text-rose-700" : gathering ? "bg-gold/15 text-[#8a6224]" : "bg-accent-soft text-accent"
          }`}
        >
          <Fi name={icon} size={14} className="mr-1 align-[-0.15em]" />{label}
          <span className="font-normal opacity-75">· {note}</span>
        </p>
        <div className="mt-1 flex items-start gap-2">
          <h1 className="min-w-0 flex-1 font-serif text-2xl font-bold leading-snug">
            {week.title || t.week.defaultTitle}
          </h1>
          <ShareButton
            className="mt-1 shrink-0 border border-line bg-white px-2.5 py-1"
            title={week.title || t.week.defaultTitle}
            text={weekText(week, formatDate(week.service_date, "ko"), koLabel)}
            path={`/weeks/${week.id}`}
          />
        </div>
        <OpenFromHash />
      </div>

      <div
        className={
          twoCol
            ? "space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-5 md:space-y-0"
            : "space-y-4"
        }
      >
        <div className="space-y-4 md:sticky md:top-20 md:space-y-5">
          {hasSermon && (
            <section className="card border-accent/20 bg-gradient-to-b from-accent-soft/60 to-white">
              <p className="label">{t.week.word}</p>
              {sermon.title && (
                <h2 className="mt-2 font-serif text-xl font-bold">
                  {sermon.title}
                </h2>
              )}
              {sermon.preacher && (
                <p className="mt-1 text-sm text-muted">{sermon.preacher}</p>
              )}
              {sermon.passages.map((p, i) => (
                <div key={i} className="mt-4">
                  <BibleRef reference={p.reference} className="inline-block rounded-full bg-accent px-3 py-1 text-sm font-semibold text-white" />
                  {p.text && (
                    <p className="mt-3 whitespace-pre-line font-serif text-[16px] leading-8 text-ink/90">
                      {p.text}
                    </p>
                  )}
                </div>
              ))}
              {sermon.summary && (
                <div className="mt-4 border-t border-line pt-4 text-[15px] leading-7 whitespace-pre-line">
                  {sermon.summary}
                </div>
              )}
            </section>
          )}

          {questions.length > 0 && (
            <section className="card">
              <p className="label">{t.week.sharing}</p>
              <ol className="mt-3 space-y-3">
                {questions.map((q, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                      {i + 1}
                    </span>
                    <span className="text-[15px] leading-7 whitespace-pre-line">
                      {q}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {week.praise && <PraiseCard praise={week.praise} t={t} lang={lang} />}
        </div>
        <div className="space-y-4 md:space-y-5">
          {week.duties.length > 0 && <DutiesCard duties={week.duties} t={t} />}
          {week.worship_order.length > 0 && (
            <section className="card">
              <p className="label">{t.week.order}</p>
              <ol className="mt-3 divide-y divide-line">
                {week.worship_order.map((w, i) => (
                  <li key={i} className="flex items-start gap-3 py-2.5">
                    <span className="w-20 shrink-0 text-sm font-semibold text-accent">
                      {w.item}
                    </span>
                    <span className="flex-1 text-[15px]">{w.detail}</span>
                    {w.person && (
                      <span className="shrink-0 text-sm text-muted">
                        {w.person}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {NEWS_CATEGORIES.map((c) => {
            const items = week.announcements.filter(
              (a) => a.category === c.value,
            );
            if (!items.length) return null;
            // 지난 주보와 내용이 같은 공지는 아래에 접어 둠
            const fresh = items.filter((a) => a.link?.status !== "same" || a.link.off);
            const same = items.filter((a) => !fresh.includes(a));
            return (
              <section key={c.value} id={c.value} className="card scroll-mt-20">
                <p className="label">
                  {c.icon} {t.cats[c.value]}
                </p>
                {fresh.length > 0 && (
                  <AnnouncementList
                    items={fresh}
                    t={t}
                    sharePath={`/weeks/${week.id}`}
                    anchors={fresh.map((a) => `a${week.announcements.indexOf(a)}`)}
                    reactKeys={fresh.map((a) => `week|${week.id}|${week.announcements.indexOf(a)}`)}
                  />
                )}
                {same.length > 0 && (
                  <details className="group/same mt-2 border-t border-line pt-2">
                    <summary className="cursor-pointer list-none text-sm text-muted [&::-webkit-details-marker]:hidden">
                      ↺ {t.week.sameFold(same.length)} <span className="inline-block transition group-open/same:rotate-180">▾</span>
                    </summary>
                    <AnnouncementList
                      items={same}
                      t={t}
                      sharePath={`/weeks/${week.id}`}
                      anchors={same.map((a) => `a${week.announcements.indexOf(a)}`)}
                      reactKeys={same.map((a) => `week|${week.id}|${week.announcements.indexOf(a)}`)}
                    />
                  </details>
                )}
              </section>
            );
          })}

          {guest && week.prayer_requests.length > 0 && (
            <section className="card">
              <p className="label">{t.week.prayer}</p>
              <p className="mt-2 text-sm text-muted"><Fi name="lock" size={14} className="mr-1 align-[-0.15em]" />{t.guest.prayerLocked}</p>
            </section>
          )}
          {!guest && week.prayer_requests.length > 0 && (
            <section id="prayer" className="card scroll-mt-20">
              <p className="label">{t.week.prayer}</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-7">
                {week.prayer_requests.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </section>
          )}

          {week.notes && (
            <section className="card">
              <p className="label">{t.week.notes}</p>
              <p className="mt-2 text-[15px] leading-7 whitespace-pre-line">
                {week.notes}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export function AnnouncementList({
  items,
  open = false,
  linkDates = true,
  t = DICTS.ko,
  sharePath,
  anchors,
  reactKeys,
}: {
  t?: Dict;
  items: Announcement[];
  open?: boolean;
  linkDates?: boolean;
  /** 공유할 때 보낼 앱 주소 (없으면 공유 버튼 없음) */
  sharePath?: string;
  /** 공지마다 붙일 #주소 (공유 링크로 들어오면 그 공지가 펼쳐짐) */
  anchors?: string[];
  /** 공감 이모지 대상 (예: week|<id>|<번호>, event|<id>) */
  reactKeys?: string[];
}) {
  return (
    <ul className="mt-3 divide-y divide-line">
      {items.map((a, i) => (
        <li key={i} id={anchors?.[i]} className="scroll-mt-20">
          <details className="group py-3" open={open}>
            <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">
                  {a.title}
                  {a.images && a.images.length > 0 && <span className="ml-1.5 text-xs font-normal text-muted">📷{a.images.length > 1 ? a.images.length : ""}</span>}
                  {a.link?.status === "updated" && !a.link.off && (
                    <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 py-0.5 align-middle text-[11px] font-medium text-accent">🔄 {t.week.updated}</span>
                  )}
                </h3>
                {(a.summary || a.when) && (
                  <p className="mt-0.5 text-sm text-ink/70">
                    {a.summary}
                    {a.summary && a.when ? " · " : ""}
                    {a.when && <span className="text-muted">{a.when}</span>}
                  </p>
                )}
              </div>
              <span className="mt-1 shrink-0 text-xs text-muted transition group-open:rotate-180">
                ▾
              </span>
            </summary>
            <div className="mt-2 border-l-2 border-gold/60 pl-3">
              {a.images && a.images.length > 0 && <ImageGallery images={a.images} />}
              {a.body && (
                <div className="text-[15px] leading-7 whitespace-pre-line break-words text-ink/85">
                  <RichText text={a.body} />
                </div>
              )}
              {(a.when || a.contact) && (
                <p className="mt-1.5 flex flex-wrap gap-x-3 text-sm text-muted">
                  {a.when &&
                    (linkDates && a.start_date ? (
                      <Link
                        href={`/calendar?view=day&date=${a.start_date}`}
                        className="text-accent underline underline-offset-2"
                      >
                        <Fi name="calendar" size={14} className="mr-1 align-[-0.15em]" />{a.when}
                      </Link>
                    ) : (
                      <span><Fi name="calendar" size={14} className="mr-1 align-[-0.15em]" />{a.when}</span>
                    ))}
                  {a.contact && <span><Fi name="phone-call" size={14} className="mr-1 align-[-0.15em]" />{a.contact}</span>}
                </p>
              )}
              {linkDates && a.start_date && !a.when && (
                <Link
                  href={`/calendar?view=day&date=${a.start_date}`}
                  className="mt-1.5 inline-block text-sm text-accent underline"
                >
                  {t.week.seeCalendar}
                </Link>
              )}
            </div>
          </details>
          {(a.tags?.length > 0 ||
            (linkDates && a.start_date) ||
            reactKeys?.[i] ||
            a.place ||
            a.address ||
            sharePath) && (
            <div className="-mt-1 mb-3 flex items-start gap-2">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {linkDates && a.start_date && (
                <Link
                  href={`/calendar?view=day&date=${a.start_date}`}
                  className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent hover:bg-accent hover:text-white"
                >
                  <Fi name="calendar" size={14} className="mr-1 align-[-0.15em]" />{Number(a.start_date.slice(5, 7))}/
                  {Number(a.start_date.slice(8))}
                  {a.time && ` ${a.time}`}
                </Link>
              )}
              {(a.place || a.address) && (
                <MapLink place={a.place} address={a.address} />
              )}
              {a.tags.map((t) => (
                <Link
                  key={t}
                  href={`/news?tag=${encodeURIComponent(t)}`}
                  className="rounded-full bg-paper px-2 py-0.5 text-xs text-accent hover:bg-accent-soft"
                >
                  #{t}
                </Link>
              ))}
              </div>
              {reactKeys?.[i] && <Reactions target={reactKeys[i]} />}
              {sharePath && (
                <ShareButton
                  className="shrink-0"
                  title={a.title}
                  text={announcementText(a)}
                  path={anchors?.[i] ? `${sharePath}#${anchors[i]}` : sharePath}
                />
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 주일예배 주보에 함께 실린 오후예배 (청년찬양예배 포함) */
function PraiseCard({ praise, t, lang }: { praise: NonNullable<Week["praise"]>; t: Dict; lang: Lang }) {
  return (
    <section className="card relative overflow-hidden border-gold/40 bg-gradient-to-b from-[#fbf3e3] to-white">
      <span aria-hidden className="absolute -right-6 -top-6 text-7xl opacity-10">
        <Fi name="music-alt" size={14} className="mr-1 align-[-0.15em]" />      </span>
      <p className="label">{praise.kind === "praise" ? `🎶 ${t.service.praise}` : `🕑 ${t.service.afternoon}`}</p>
      <p className="mt-1 text-xs text-muted">
        {[formatDate(praise.date || null, lang), praise.kind === "praise" ? t.service.praiseNote : praise.time].filter(Boolean).join(" · ")}
      </p>
      {praise.title && <h2 className="mt-2 font-serif text-xl font-bold">{praise.title}</h2>}
      {praise.preacher && <p className="mt-1 text-sm text-muted">{praise.preacher}</p>}
      {praise.passages.map((p, i) => (
        <div key={i} className="mt-3">
          <BibleRef reference={p.reference} className="inline-block rounded-full bg-[#8a6224] px-3 py-1 text-sm font-semibold text-white" />
          {p.text && <p className="mt-2 whitespace-pre-line font-serif text-[15px] leading-7 text-ink/90">{p.text}</p>}
        </div>
      ))}
      {praise.worship_order.length > 0 && (
        <ol className="mt-3 divide-y divide-line">
          {praise.worship_order.map((w, i) => (
            <li key={i} className="flex items-start gap-3 py-2">
              <span className="w-20 shrink-0 text-sm font-semibold text-[#8a6224]">{w.item}</span>
              <span className="flex-1 text-[15px]">{w.detail}</span>
              {w.person && <span className="shrink-0 text-sm text-muted">{w.person}</span>}
            </li>
          ))}
        </ol>
      )}
      {praise.notes && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-ink/80">{praise.notes}</p>}
    </section>
  );
}

/** 봉사자 · 대표기도 (이번 주 / 다음 주) */
function DutiesCard({ duties, t }: { duties: Week["duties"]; t: Dict }) {
  const groups = (["this", "next"] as const)
    .map((when) => ({ when, items: duties.filter((d) => d.when === when) }))
    .filter((g) => g.items.length);
  return (
    <section className="card">
      <p className="label"><Fi name="hand-holding-heart" size={14} className="mr-1 align-[-0.15em]" />{t.service.duties}</p>
      <div className={`mt-2 grid gap-4 ${groups.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {groups.map((g) => (
          <div key={g.when}>
            {groups.length > 1 || g.when === "next" ? (
              <p className={`mb-1 text-xs font-semibold ${g.when === "next" ? "text-gold" : "text-accent"}`}>
                {g.when === "next" ? t.service.nextWeek : t.service.thisWeek}
              </p>
            ) : null}
            <dl className="divide-y divide-line">
              {g.items.map((d, i) => (
                <div key={i} className="flex gap-3 py-2">
                  <dt className="w-20 shrink-0 text-sm font-semibold text-ink/70">{d.role}</dt>
                  <dd className="min-w-0 flex-1 text-[15px]">{d.names}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
