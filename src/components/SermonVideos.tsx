"use client";

import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";

type Video = { id: string; title: string };

/** 첫 화면 설교 영상: 썸네일을 누르면 그 자리에서 재생, 아래 다른 영상으로 바꿔 볼 수 있음 */
export default function SermonVideos({ videos, channelUrl }: { videos: Video[]; channelUrl: string }) {
  const { t } = useI18n();
  const [cur, setCur] = useState(videos[0]);
  const [playing, setPlaying] = useState(false);
  const pick = (v: Video) => {
    setCur(v);
    setPlaying(true);
  };
  return (
    <section className="card mb-4 overflow-hidden p-0">
      <div className="flex items-center justify-between px-4 pb-2 pt-3">
        <p className="label">▶ {t.video.title}</p>
        <a href={channelUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-muted hover:text-ink">
          {t.video.channel} ↗
        </a>
      </div>
      <div className="relative aspect-video w-full bg-black">
        {playing ? (
          <iframe
            key={cur.id}
            src={`https://www.youtube-nocookie.com/embed/${cur.id}?autoplay=1&rel=0&playsinline=1`}
            title={cur.title}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0" aria-label={cur.title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${cur.id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition group-hover:bg-black/25">
              <span className="flex h-14 w-20 items-center justify-center rounded-2xl bg-red-600 text-2xl text-white shadow-lg">▶</span>
            </span>
          </button>
        )}
      </div>
      <p className="px-4 pt-3 text-[15px] font-semibold leading-6">{cur.title}</p>
      {videos.length > 1 && (
        <div className="mt-2 border-t border-line px-4 pb-3 pt-2">
          <p className="mb-2 text-xs text-muted">{t.video.more}</p>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {videos
              .filter((v) => v.id !== cur.id)
              .map((v) => (
                <button key={v.id} type="button" onClick={() => pick(v)} className="w-36 shrink-0 text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />
                  <span className="mt-1 line-clamp-2 text-xs leading-4 text-ink/80">{v.title}</span>
                </button>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}
