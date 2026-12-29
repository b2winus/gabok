/** Flaticon UIcons (regular rounded). name = fi-rr-<name> 의 <name> */
export default function Fi({ name, size = 18, className = "" }: { name: string; size?: number; className?: string }) {
  return <i aria-hidden className={`fi fi-rr-${name} inline-flex shrink-0 leading-none ${className}`} style={{ fontSize: size }} />;
}
