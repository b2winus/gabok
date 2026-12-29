import Fi from "./Fi";

/** 바로가기 아이콘: UIcons가 있으면 그것, 없으면 이모지 */
export default function QuickIcon({ item, size = 28 }: { item: { icon: string; fi?: string }; size?: number }) {
  return item.fi ? (
    <Fi name={item.fi} size={size * 0.85} className="text-accent" />
  ) : (
    <span aria-hidden className="leading-none" style={{ fontSize: size * 0.85 }}>{item.icon}</span>
  );
}
