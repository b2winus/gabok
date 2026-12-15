import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { Embed, embedOf } from "@/components/Embeds";

/**
 * 배움터 본문: 마크다운을 해석해서 보여 줌 (제목·목록·굵게·인용·표·코드 등).
 * HTML 태그는 그대로 실행하지 않음(react-markdown 기본). 줄바꿈 한 번도 줄바꿈으로.
 * 주소만 있는 링크(유튜브·사진·음원·영상·구글 드라이브)는 그 자리에 바로 보여 줌.
 */
const components: Components = {
  h1: ({ children }) => <h2 className="mt-7 mb-2 font-serif text-[1.35rem] font-bold leading-snug">{children}</h2>,
  h2: ({ children }) => <h3 className="mt-6 mb-2 font-serif text-xl font-bold leading-snug">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-5 mb-1.5 text-lg font-bold leading-snug">{children}</h4>,
  h4: ({ children }) => <h5 className="mt-4 mb-1 font-bold">{children}</h5>,
  h5: ({ children }) => <h6 className="mt-4 mb-1 font-semibold">{children}</h6>,
  h6: ({ children }) => <h6 className="mt-4 mb-1 font-semibold text-ink/70">{children}</h6>,
  p: ({ children }) => <p className="my-3">{children}</p>,
  ul: ({ children }) => <ul className="my-3 list-disc space-y-1 pl-6 marker:text-accent">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-1 pl-6 marker:text-accent">{children}</ol>,
  li: ({ children }) => <li className="pl-1 [&>ol]:my-1 [&>p]:my-1 [&>ul]:my-1">{children}</li>,
  blockquote: ({ children }) => <blockquote className="my-4 rounded-r-xl border-l-4 border-gold/60 bg-paper/70 px-4 py-1 text-ink/80">{children}</blockquote>,
  hr: () => <hr className="my-6 border-line" />,
  strong: ({ children }) => <strong className="font-bold text-ink">{children}</strong>,
  del: ({ children }) => <del className="text-ink/50">{children}</del>,
  code: ({ children, className }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded bg-paper px-1.5 py-0.5 text-[0.9em]">{children}</code>
    ),
  pre: ({ children }) => <pre className="my-3 overflow-x-auto rounded-xl bg-paper p-3 text-sm leading-6">{children}</pre>,
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm leading-6">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-line bg-paper px-2.5 py-1.5 text-left font-semibold">{children}</th>,
  td: ({ children }) => <td className="border border-line px-2.5 py-1.5 align-top">{children}</td>,
  img: ({ src, alt }) =>
    typeof src === "string" && /^(https?:\/\/|\/api\/img\/)/.test(src) ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt ?? ""} loading="lazy" className="my-3 max-h-[70vh] w-full rounded-xl object-contain" />
    ) : null,
  a: ({ href, children }) => {
    if (!href) return <>{children}</>;
    const bare = typeof children === "string" && children.replace(/\/$/, "") === href.replace(/\/$/, "");
    if (bare && embedOf(href)) return <Embed url={href} />;
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="break-words text-accent underline underline-offset-2">
        {children}
      </a>
    );
  },
};

export default function Markdown({ text }: { text: string }) {
  return (
    <div className="text-[15px] leading-8 md:text-base [&>*:first-child]:mt-0">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
