/* eslint-disable @next/next/no-img-element */
/** 바로가기 아이콘: 그림이 있으면 그림, 없으면 이모지 */
export default function QuickIcon({ item, size = 28 }: { item: { icon: string; img?: string }; size?: number }) {
  return item.img ? (
    <img src={item.img} alt="" width={size} height={size} className="shrink-0" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="leading-none" style={{ fontSize: size * 0.85 }}>{item.icon}</span>
  );
}
