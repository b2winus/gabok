/**
 * 글 속 링크를 앱 안에서 바로 보이게 (임베드)
 * - 유튜브(일반·shorts·youtu.be) → 플레이어
 * - 사진(jpg·png·gif·webp) → 이미지
 * - 음원(mp3·m4a·wav·ogg·aac) → 오디오 플레이어
 * - 영상 파일(mp4·webm·mov) → 비디오 플레이어
 * - 구글 드라이브 파일 → 미리보기
 * 그 밖의 주소는 링크로
 */
const URL_SPLIT = /(https?:\/\/[^\s<>"']+)/g;

function youtubeId(u: URL): string | null {
  const h = u.hostname.replace(/^www\.|^m\./, "");
  if (h === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
  if (h === "youtube.com" || h === "music.youtube.com") {
    if (u.pathname === "/watch") return u.searchParams.get("v");
    const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/);
    if (m) return m[2];
  }
  return null;
}

type Kind = { type: "youtube"; id: string; start: number; tall: boolean } | { type: "image" | "audio" | "video" | "drive"; src: string } | null;

export function embedOf(raw: string): Kind {
  let u: URL;
  try {
    u = new URL(raw.replace(/[).,!?]+$/, ""));
  } catch {
    return null;
  }
  const id = youtubeId(u);
  if (id && /^[\w-]{6,20}$/.test(id)) {
    const t = u.searchParams.get("t") ?? u.searchParams.get("start") ?? "";
    const start = Number(t.replace(/s$/, "")) || 0;
    return { type: "youtube", id, start, tall: u.pathname.startsWith("/shorts/") };
  }
  const path = u.pathname.toLowerCase();
  if (/\.(jpe?g|png|gif|webp|avif)$/.test(path)) return { type: "image", src: u.href };
  if (/\.(mp3|m4a|wav|ogg|oga|aac|flac)$/.test(path)) return { type: "audio", src: u.href };
  if (/\.(mp4|webm|mov|m4v)$/.test(path)) return { type: "video", src: u.href };
  const drive = u.hostname === "drive.google.com" && u.pathname.match(/\/file\/d\/([\w-]+)/);
  if (drive) return { type: "drive", src: `https://drive.google.com/file/d/${drive[1]}/preview` };
  return null;
}

export function Embed({ url }: { url: string }) {
  const e = embedOf(url);
  const box = "my-2 block w-full overflow-hidden rounded-xl bg-black/5";
  if (!e) return null;
  if (e.type === "youtube")
    return (
      <span className={`${box} ${e.tall ? "mx-auto aspect-[9/16] max-w-xs" : "aspect-video"}`}>
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${e.id}?rel=0&playsinline=1${e.start ? `&start=${e.start}` : ""}`}
          title="YouTube"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </span>
    );
  if (e.type === "image")
    return (
      <a href={e.src} target="_blank" rel="noopener noreferrer" className={box}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={e.src} alt="" loading="lazy" className="max-h-[70vh] w-full object-contain" />
      </a>
    );
  if (e.type === "audio") return <audio controls preload="none" src={e.src} className="my-2 block w-full" />;
  if (e.type === "video") return <video controls preload="metadata" playsInline src={e.src} className={`${box} max-h-[70vh]`} />;
  return (
    <span className={`${box} aspect-video`}>
      <iframe className="h-full w-full" src={e.src} title="Google Drive" loading="lazy" allow="autoplay" />
    </span>
  );
}

/** 글을 보여 주면서 링크는 누를 수 있게, 영상·사진·음원은 그 자리에 바로 */
export default function RichText({ text, linkClass = "text-accent" }: { text: string; linkClass?: string }) {
  const parts = text.split(URL_SPLIT);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          embedOf(p) ? (
            <Embed key={i} url={p} />
          ) : (
            <a key={i} href={p} target="_blank" rel="noopener noreferrer" className={`break-all underline underline-offset-2 ${linkClass}`}>
              {p}
            </a>
          )
        ) : (
          p
        ),
      )}
    </>
  );
}
