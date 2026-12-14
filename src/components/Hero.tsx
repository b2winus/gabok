import Image from "next/image";
import hero from "../../public/hero.jpg";

/** '가라, 복이 되라' 배경 그림: 해 뜨는 언덕길을 걷는 여행자 */
export default function Hero({ className = "", position = "48% 50%", priority = false }: { className?: string; position?: string; priority?: boolean }) {
  return (
    <Image
      src={hero}
      alt=""
      aria-hidden
      fill
      priority={priority}
      placeholder="blur"
      sizes="100vw"
      className={`object-cover ${className}`}
      style={{ objectPosition: position }}
    />
  );
}
