import { bibleUrl, type BibleVersion } from "@/lib/bible";

/** 성경 본문 표기. 알아볼 수 있으면 누르면 대한성서공회 성경 본문이 새 창으로 열림 */
export default function BibleRef({
  reference,
  className = "",
  version = "GAE",
}: {
  reference: string;
  className?: string;
  version?: BibleVersion;
}) {
  const url = bibleUrl(reference, version);
  if (!url) return <span className={className}>{reference}</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`${className} hover:opacity-85`} title="대한성서공회 성경 본문 보기">
      {reference}
      <span aria-hidden className="ml-1 text-[0.8em] opacity-75">↗</span>
    </a>
  );
}
