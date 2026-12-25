"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import WeekView from "@/components/WeekView";
import { DICTS } from "@/lib/i18n";
import {
  NEWS_CATEGORIES,
  SERVICE_TYPES,
  isPraiseSunday,
  koTime,
  DUTY_ROLES,
  type Announcement,
  type Duty,
  type Passage,
  type PraiseService,
  type Week,
  type WorshipItem,
} from "@/lib/types";
import { deleteWeek, saveWeek, sourceFileUrl } from "../../actions";
import SermonFill from "./SermonFill";
import PassageFill from "./PassageFill";
import TagInput from "./TagInput";

const isSunday = (d: string) => new Date(d + "T00:00:00Z").getUTCDay() === 0;

function List<T>({
  items,
  onChange,
  blank,
  render,
  addLabel,
}: {
  items: T[];
  onChange: (v: T[]) => void;
  blank: T;
  render: (item: T, set: (v: T) => void) => React.ReactNode;
  addLabel: string;
}) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex gap-2 rounded-xl bg-paper p-2">
          <div className="flex-1 space-y-1.5">
            {render(it, (v) => onChange(items.map((x, j) => (j === i ? v : x))))}
          </div>
          <div className="flex flex-col text-xs text-muted">
            <button type="button" onClick={() => move(i, -1)} className="px-1.5 py-1 hover:text-ink">▲</button>
            <button type="button" onClick={() => move(i, 1)} className="px-1.5 py-1 hover:text-ink">▼</button>
            <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="px-1.5 py-1 hover:text-red-600">✕</button>
          </div>
        </div>
      ))}
      <button type="button" className="text-sm font-medium text-accent" onClick={() => onChange([...items, blank])}>
        + {addLabel}
      </button>
    </div>
  );
}

/** 앞선 주보와 같은 공지인지 보여 주고, 아니면 "새 공지로 보기"로 끊을 수 있게 */
function LinkBadge({ a, setA }: { a: Announcement; setA: (v: Announcement) => void }) {
  const l = a.link;
  if (!l) return null;
  const date = l.date ? `${Number(l.date.slice(5, 7))}/${Number(l.date.slice(8))}` : "이전";
  if (l.off)
    return (
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
        새 공지로 표시 ({date} 주보와 비교 안 함)
        <button type="button" className="text-accent underline" onClick={() => setA({ ...a, link: { ...l, off: false } })}>
          다시 비교하기
        </button>
      </p>
    );
  return (
    <p className={`flex flex-wrap items-center gap-2 rounded-lg px-2 py-1 text-xs ${l.status === "same" ? "bg-white text-muted" : "bg-accent-soft text-accent"}`}>
      {l.status === "same"
        ? `↺ ${date} 주보와 같은 공지: 주보에선 접어 두고, 소식에는 한 번만 보여요`
        : `🔄 ${date} 주보 공지의 업데이트 (${l.changes.join("·")} 바뀜): 소식에는 새 내용만 보여요`}
      <button type="button" className="underline" onClick={() => setA({ ...a, link: { ...l, off: true } })}>
        새 공지로 보기
      </button>
    </p>
  );
}

export default function Editor({ initial, ai, sermonPrompt }: { initial: Week; ai: boolean; sermonPrompt: string }) {
  const router = useRouter();
  const [w, setW] = useState<Week>(initial);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof Week>(k: K, v: Week[K]) => setW((p) => ({ ...p, [k]: v }));
  const setSermon = (patch: Partial<Week["sermon"]>) => setW((p) => ({ ...p, sermon: { ...p.sermon, ...patch } }));

  function save(publish?: boolean) {
    start(async () => {
      const { status: _s, ...rest } = w;
      void _s;
      const res = await saveWeek(
        w.id,
        {
          service_date: rest.service_date,
          service_type: rest.service_type,
          service_time: rest.service_type === "special" ? rest.service_time : "",
          praise: rest.praise,
          duties: rest.duties.filter((d) => d.role.trim() || d.names.trim()),
          title: rest.title,
          sermon: { ...rest.sermon, questions: rest.sermon.questions.filter((q) => q.trim()) },
          worship_order: rest.worship_order,
          announcements: rest.announcements,
          prayer_requests: rest.prayer_requests.filter((p) => p.trim()),
          notes: rest.notes,
        },
        publish,
      );
      if ("error" in res && res.error) setMsg("저장 실패: " + res.error);
      else {
        if (publish !== undefined) set("status", publish ? "published" : "draft");
        if ("announcements" in res && res.announcements) set("announcements", res.announcements);
        setMsg(publish === true ? "게시했어요! 청년들이 지금 볼 수 있어요." : publish === false ? "게시를 내렸어요." : "저장했어요.");
        router.refresh();
      }
    });
  }

  async function openSource(path: string) {
    const url = await sourceFileUrl(path);
    if (url) window.open(url, "_blank");
  }

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            w.status === "published" ? "bg-accent-soft text-accent" : "bg-white text-muted"
          }`}
        >
          {w.status === "published" ? "게시됨" : "임시저장 (청년들에게 안 보임)"}
        </span>
        <div className="grid grid-cols-2 rounded-xl bg-white p-1 text-sm">
          {(["edit", "preview"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-1.5 ${tab === t ? "bg-accent text-white" : "text-muted"}`}>
              {t === "edit" ? "수정" : "미리보기"}
            </button>
          ))}
        </div>
      </div>

      {w.source_path && (
        <p className="text-xs text-muted">
          원본:{" "}
          {w.source_path.split("\n").map((p, i) => (
            <button key={p} className="mr-2 underline" onClick={() => openSource(p)}>
              {w.source_name?.split(", ")[i] ?? `파일 ${i + 1}`}
            </button>
          ))}
        </p>
      )}

      {tab === "preview" ? (
        <WeekView week={w} t={DICTS.ko} lang="ko" />
      ) : (
        <div className="space-y-4">
          <section className="card space-y-2">
            <p className="label">기본</p>
            <input type="date" className="input" value={w.service_date ?? ""} onChange={(e) => set("service_date", e.target.value || null)} />
            <input className="input" placeholder="제목" value={w.title} onChange={(e) => set("title", e.target.value)} />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SERVICE_TYPES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => set("service_type", s.value)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm ${w.service_type === s.value ? "border-accent bg-accent text-white" : "border-line bg-white"}`}
                >
                  {s.icon} {s.label} <span className="text-xs opacity-70">{s.value === "special" ? "주중" : koTime(s.time)}</span>
                </button>
              ))}
            </div>
            {w.service_type === "special" && (
              <div className="space-y-1.5 rounded-xl bg-paper p-2.5">
                <p className="text-xs text-muted">
                  성탄절·송구영신·고난주간처럼 주일이 아닌 날 드리는 예배예요. 날짜와 시각을 넣으면 캘린더 그날에 따로 보이고, 첫 화면에도 특별예배 탭으로 떠요.
                </p>
                <label className="block text-[11px] text-muted">
                  예배 시각
                  <input type="time" className="input" value={w.service_time} onChange={(e) => set("service_time", e.target.value)} />
                </label>
                {w.service_date && isSunday(w.service_date) && (
                  <p className="text-xs text-amber-700">이 날짜는 주일이에요. 주일 예배라면 주일예배나 전체모임을 고르는 게 맞을 수 있어요.</p>
                )}
              </div>
            )}
          </section>

          <section className="card space-y-2">
            <p className="label">말씀</p>
            <SermonFill
              ai={ai}
              prompt={sermonPrompt}
              onSermon={(n) =>
                setW((p) => ({
                  ...p,
                  sermon: {
                    title: n.title || p.sermon.title,
                    preacher: n.preacher || p.sermon.preacher,
                    passages: n.passages?.length ? n.passages : p.sermon.passages,
                    summary: n.summary || p.sermon.summary,
                    questions: n.questions?.length ? n.questions : p.sermon.questions,
                  },
                }))
              }
            />
            <input className="input" placeholder="설교 제목" value={w.sermon.title} onChange={(e) => setSermon({ title: e.target.value })} />
            <input className="input" placeholder="설교자" value={w.sermon.preacher} onChange={(e) => setSermon({ preacher: e.target.value })} />
            <List<Passage>
              items={w.sermon.passages}
              onChange={(passages) => setSermon({ passages })}
              blank={{ reference: "", text: "" }}
              addLabel="본문 추가"
              render={(p, setP) => (
                <>
                  <input className="input" placeholder="예: 요한복음 3:16-21" value={p.reference} onChange={(e) => setP({ ...p, reference: e.target.value })} />
                  <PassageFill reference={p.reference} hasText={!!p.text.trim()} onFill={(text) => setP({ ...p, text })} />
                  <textarea className="input min-h-24" placeholder="본문 내용 (선택)" value={p.text} onChange={(e) => setP({ ...p, text: e.target.value })} />
                </>
              )}
            />
            <textarea className="input min-h-24" placeholder="설교 요약 (선택)" value={w.sermon.summary} onChange={(e) => setSermon({ summary: e.target.value })} />
            <p className="pt-1 text-xs font-semibold text-muted">소그룹 나눔 질문</p>
            <List<string>
              items={w.sermon.questions}
              onChange={(questions) => setSermon({ questions })}
              blank=""
              addLabel="나눔 질문 추가"
              render={(q, setQ) => <textarea className="input min-h-16" value={q} onChange={(e) => setQ(e.target.value)} />}
            />
          </section>

          <section className="card space-y-2">
            <p className="label">예배 순서</p>
            <List<WorshipItem>
              items={w.worship_order}
              onChange={(v) => set("worship_order", v)}
              blank={{ item: "", detail: "", person: "" }}
              addLabel="순서 추가"
              render={(it, setIt) => (
                <div className="grid grid-cols-[5.5rem_1fr_5rem] gap-1.5">
                  <input className="input px-2" placeholder="순서" value={it.item} onChange={(e) => setIt({ ...it, item: e.target.value })} />
                  <input className="input px-2" placeholder="내용" value={it.detail} onChange={(e) => setIt({ ...it, detail: e.target.value })} />
                  <input className="input px-2" placeholder="담당" value={it.person} onChange={(e) => setIt({ ...it, person: e.target.value })} />
                </div>
              )}
            />
          </section>

          {w.service_type === "sunday" && (
            <PraiseEditor
              value={w.praise}
              suggestDate={w.service_date}
              onChange={(v) => set("praise", v)}
            />
          )}

          <DutiesEditor value={w.duties} onChange={(v) => set("duties", v)} />

          <section className="card space-y-2">
            <p className="label">광고 · 소식</p>
            <List<Announcement>
              items={w.announcements}
              onChange={(v) => set("announcements", v)}
              blank={{ category: "youth", title: "", summary: "", body: "", when: "", start_date: "", end_date: "", time: "", place: "", address: "", contact: "", tags: [] }}
              addLabel="광고 추가"
              render={(a, setA) => (
                <>
                  <LinkBadge a={a} setA={setA} />
                  <div className="flex flex-wrap gap-1">
                    {NEWS_CATEGORIES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setA({ ...a, category: c.value })}
                        className={`rounded-full border px-2.5 py-1 text-xs ${
                          a.category === c.value ? "border-accent bg-accent text-white" : "border-line bg-white text-muted"
                        }`}
                      >
                        {c.icon} {c.label}
                      </button>
                    ))}
                  </div>
                  <input className="input font-semibold" placeholder="제목" value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} />
                  <input className="input" placeholder="한 줄 요약 (접혀 있을 때 보여요)" value={a.summary} onChange={(e) => setA({ ...a, summary: e.target.value })} />
                  <textarea className="input min-h-20" placeholder="내용" value={a.body} onChange={(e) => setA({ ...a, body: e.target.value })} />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input className="input" placeholder="일시·기한" value={a.when} onChange={(e) => setA({ ...a, when: e.target.value })} />
                    <input className="input" placeholder="문의" value={a.contact} onChange={(e) => setA({ ...a, contact: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-[1fr_1fr_6rem] gap-1.5">
                    <label className="text-[11px] text-muted">
                      캘린더 날짜
                      <input type="date" className="input px-2" value={a.start_date} onChange={(e) => setA({ ...a, start_date: e.target.value })} />
                    </label>
                    <label className="text-[11px] text-muted">
                      끝나는 날 (선택)
                      <input type="date" className="input px-2" value={a.end_date} onChange={(e) => setA({ ...a, end_date: e.target.value })} />
                    </label>
                    <label className="text-[11px] text-muted">
                      시각
                      <input type="time" className="input px-2" value={a.time} onChange={(e) => setA({ ...a, time: e.target.value })} />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input className="input" placeholder="장소 (예: 교육관)" value={a.place} onChange={(e) => setA({ ...a, place: e.target.value })} />
                    <input className="input" placeholder="지도용 주소 (선택)" value={a.address} onChange={(e) => setA({ ...a, address: e.target.value })} />
                  </div>
                  <TagInput tags={a.tags} onChange={(tags) => setA({ ...a, tags })} />
                </>
              )}
            />
          </section>

          <section className="card space-y-2">
            <p className="label">기도제목</p>
            <List<string>
              items={w.prayer_requests}
              onChange={(v) => set("prayer_requests", v)}
              blank=""
              addLabel="기도제목 추가"
              render={(p, setP) => <input className="input" value={p} onChange={(e) => setP(e.target.value)} />}
            />
          </section>

          <section className="card space-y-2">
            <p className="label">그 밖에</p>
            <textarea className="input min-h-20" value={w.notes} onChange={(e) => set("notes", e.target.value)} />
          </section>
        </div>
      )}

      <div className="sticky bottom-20 z-10 card flex flex-wrap items-center gap-2 p-3 shadow-lg">
        <button className="btn-ghost" disabled={pending} onClick={() => save()}>저장</button>
        {w.status === "published" ? (
          <button className="btn-ghost" disabled={pending} onClick={() => save(false)}>게시 내리기</button>
        ) : (
          <button className="btn flex-1" disabled={pending} onClick={() => save(true)}>저장하고 게시</button>
        )}
        <button
          className="ml-auto text-sm text-red-600"
          disabled={pending}
          onClick={() => {
            if (window.confirm("이 주보를 지울까요? 되돌릴 수 없어요.")) start(() => deleteWeek(w.id));
          }}
        >
          삭제
        </button>
        {msg && <p className="w-full text-sm text-accent">{msg}</p>}
      </div>
    </div>
  );
}

const emptyPraise: PraiseService = { kind: "afternoon", date: "", time: "", title: "", preacher: "", passages: [], worship_order: [], notes: "" };

/** 오후예배 (일반 오후예배 또는 홀수달 넷째 주일 청년찬양예배) */
function PraiseEditor({
  value,
  suggestDate,
  onChange,
}: {
  value: PraiseService | null;
  suggestDate: string | null;
  onChange: (v: PraiseService | null) => void;
}) {
  if (!value) {
    const praise = !!suggestDate && isPraiseSunday(suggestDate);
    return (
      <section className="card flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="label">오후예배</p>
          <p className="mt-1 text-sm text-muted">
            {praise ? "이번 주는 홀수달 넷째 주일, 청년찬양예배 날이에요. " : ""}주보에 실린 오후예배 순서·말씀을 따로 넣어요.
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost py-1.5"
          onClick={() =>
            onChange({ ...emptyPraise, kind: praise ? "praise" : "afternoon", time: praise ? "13:20" : "", date: suggestDate ?? "" })
          }
        >
          + 오후예배 넣기
        </button>
      </section>
    );
  }
  const set = (patch: Partial<PraiseService>) => onChange({ ...value, ...patch });
  return (
    <section className="card space-y-2 border-gold/40">
      <div className="flex items-center justify-between">
        <p className="label">오후예배</p>
        <button type="button" className="text-xs text-muted underline" onClick={() => onChange(null)}>
          빼기
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["afternoon", "오후예배"],
            ["praise", "🎶 청년찬양예배"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => set({ kind: k, time: k === "praise" && !value.time ? "13:20" : value.time })}
            className={`rounded-full border px-3 py-1 text-sm ${value.kind === k ? "border-accent bg-accent text-white" : "border-line bg-white"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_7rem] gap-1.5">
        <input type="date" className="input" value={value.date} onChange={(e) => set({ date: e.target.value })} />
        <input type="time" className="input" value={value.time} onChange={(e) => set({ time: e.target.value })} />
      </div>
      <input className="input" placeholder="설교 제목 / 주제" value={value.title} onChange={(e) => set({ title: e.target.value })} />
      <input className="input" placeholder="설교자" value={value.preacher} onChange={(e) => set({ preacher: e.target.value })} />
      <List<Passage>
        items={value.passages}
        onChange={(passages) => set({ passages })}
        blank={{ reference: "", text: "" }}
        addLabel="본문 추가"
        render={(x, setP) => (
          <>
            <input className="input" placeholder="예: 시편 23:1-6" value={x.reference} onChange={(e) => setP({ ...x, reference: e.target.value })} />
            <PassageFill reference={x.reference} hasText={!!x.text.trim()} onFill={(text) => setP({ ...x, text })} />
            <textarea className="input min-h-20" placeholder="본문 내용 (선택)" value={x.text} onChange={(e) => setP({ ...x, text: e.target.value })} />
          </>
        )}
      />
      <p className="pt-1 text-xs font-semibold text-muted">순서</p>
      <List<WorshipItem>
        items={value.worship_order}
        onChange={(v) => set({ worship_order: v })}
        blank={{ item: "", detail: "", person: "" }}
        addLabel="순서 추가"
        render={(x, setIt) => (
          <div className="grid grid-cols-[5.5rem_1fr_5rem] gap-1.5">
            <input className="input px-2" placeholder="순서" value={x.item} onChange={(e) => setIt({ ...x, item: e.target.value })} />
            <input className="input px-2" placeholder="내용" value={x.detail} onChange={(e) => setIt({ ...x, detail: e.target.value })} />
            <input className="input px-2" placeholder="담당" value={x.person} onChange={(e) => setIt({ ...x, person: e.target.value })} />
          </div>
        )}
      />
      <textarea className="input min-h-16" placeholder="안내 (선택)" value={value.notes} onChange={(e) => set({ notes: e.target.value })} />
    </section>
  );
}

/** 봉사자: 대표기도·안내위원·헌금위원·설거지봉사 (이번 주 / 다음 주) */
function DutiesEditor({ value, onChange }: { value: Duty[]; onChange: (v: Duty[]) => void }) {
  const addDefaults = () =>
    onChange([
      ...value,
      ...DUTY_ROLES.map((role) => ({ role, names: "", when: "this" as const })),
      { role: "대표기도", names: "", when: "next" as const },
    ]);
  return (
    <section className="card space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="label">봉사자 · 대표기도</p>
        {!value.length && (
          <button type="button" className="text-xs text-accent underline" onClick={addDefaults}>
            기본 칸 채우기
          </button>
        )}
      </div>
      <List<Duty>
        items={value}
        onChange={onChange}
        blank={{ role: "", names: "", when: "this" }}
        addLabel="봉사 추가"
        render={(d, setD) => (
          <div className="grid grid-cols-[4.5rem_6rem_1fr] gap-1.5">
            <select className="input px-1.5" value={d.when} onChange={(e) => setD({ ...d, when: e.target.value === "next" ? "next" : "this" })}>
              <option value="this">이번 주</option>
              <option value="next">다음 주</option>
            </select>
            <input className="input px-2" list="duty-roles" placeholder="봉사" value={d.role} onChange={(e) => setD({ ...d, role: e.target.value })} />
            <input className="input px-2" placeholder="이름 (쉼표로 여러 명)" value={d.names} onChange={(e) => setD({ ...d, names: e.target.value })} />
          </div>
        )}
      />
      <datalist id="duty-roles">
        {DUTY_ROLES.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
    </section>
  );
}
