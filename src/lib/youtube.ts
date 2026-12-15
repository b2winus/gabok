import { unstable_cache } from "next/cache";

// 보성교회 유튜브 채널 (@보성교회1960)
export const CHANNEL_ID = "UCUL76ac-RZMOtVC6lMkoSnQ";
export const CHANNEL_URL = "https://www.youtube.com/@%EB%B3%B4%EC%84%B1%EA%B5%90%ED%9A%8C1960";

export type Video = { id: string; title: string };

const HEADERS = {
  "Accept-Language": "ko-KR,ko;q=0.9",
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
};
const REVALIDATE = 1800; // 30분마다 새로 확인

type Text = { simpleText?: string; runs?: { text: string }[]; content?: string } | undefined;
const text = (t: Text) => t?.simpleText ?? t?.runs?.map((r) => r.text).join("") ?? t?.content ?? "";

/** 채널 '라이브' 탭 (주일예배는 실시간 방송으로 올라옴) 의 영상 목록. 최신순 */
async function fromStreamsTab(): Promise<Video[]> {
  const res = await fetch(`https://www.youtube.com/channel/${CHANNEL_ID}/streams`, { headers: HEADERS, cache: "no-store" });
  if (!res.ok) return [];
  const html = await res.text();
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m) return [];
  const out: Video[] = [];
  const seen = new Set<string>();
  const walk = (o: unknown): void => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(walk);
    const r = o as Record<string, unknown>;
    // 예정된 방송은 건너뜀
    if (typeof r.videoId === "string" && r.title && !r.upcomingEventData && !seen.has(r.videoId)) {
      const title = text(r.title as Text);
      if (title) {
        seen.add(r.videoId);
        out.push({ id: r.videoId, title });
      }
    }
    const meta = (r.metadata as { lockupMetadataViewModel?: { title?: Text } } | undefined)?.lockupMetadataViewModel;
    if (typeof r.contentId === "string" && meta && !seen.has(r.contentId)) {
      seen.add(r.contentId);
      out.push({ id: r.contentId, title: text(meta.title) });
    }
    for (const v of Object.values(r)) walk(v);
  };
  walk(JSON.parse(m[1]));
  return out;
}

/** 예비: 채널 RSS (가끔 응답이 없을 때가 있음) */
async function fromRss(): Promise<Video[]> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`, { cache: "no-store" });
  if (!res.ok) return [];
  const xml = await res.text();
  const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  return [...xml.matchAll(/<entry>[\s\S]*?<yt:videoId>([\w-]{11})<\/yt:videoId>[\s\S]*?<title>([\s\S]*?)<\/title>/g)].map((m) => ({ id: m[1], title: decode(m[2]) }));
}

/**
 * 첫 화면용 설교 영상: 가장 최근 '주일예배' 영상을 크게, 나머지 최근 영상 몇 개.
 * 유튜브에서 못 가져오면 빈 목록 (화면에서 영상 칸을 숨김)
 */
async function load(limit: number): Promise<Video[]> {
  let list: Video[] = [];
  try {
    list = await fromStreamsTab();
  } catch {}
  if (!list.length) {
    try {
      list = await fromRss();
    } catch {}
  }
  const main = list.find((v) => /주일\s*예배/.test(v.title)) ?? list[0];
  if (!main) return [];
  return [main, ...list.filter((v) => v.id !== main.id)].slice(0, limit);
}

// 채널 페이지가 커서(1MB+) 결과 목록만 30분 저장
export const latestSermons = unstable_cache((limit: number = 5) => load(limit), ["sermon-videos"], { revalidate: REVALIDATE });
