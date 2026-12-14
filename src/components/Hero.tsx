import { getImageProps } from "next/image";
import hero from "../../public/hero.jpg";
import heroTall from "../../public/hero-tall.jpg";

/**
 * '가라, 복이 되라' 배경 그림: 해 뜨는 언덕길을 걷는 여행자.
 * `tall`에 미디어 쿼리를 주면 그 화면(세로로 긴 폰 등)에서는 세로 그림을 씁니다.
 */
export default function Hero({
  className = "",
  position = "48% 50%",
  tallPosition = "50% 60%",
  tall,
  priority = false,
}: {
  className?: string;
  position?: string;
  tallPosition?: string;
  tall?: string;
  priority?: boolean;
}) {
  const common = { alt: "", fill: true, priority, sizes: "100vw" } as const;
  const { props: wide } = getImageProps({ ...common, src: hero, placeholder: "blur" });
  const { props: narrow } = getImageProps({ ...common, src: heroTall });

  return (
    <>
      {tall && (
        <style>{`@media ${tall}{.hero-pic img{object-position:${tallPosition}!important}}`}</style>
      )}
      <picture className="hero-pic">
        {tall && <source media={tall} srcSet={narrow.srcSet} sizes={narrow.sizes} />}
        <img
          {...wide}
          alt=""
          aria-hidden
          className={`object-cover ${className}`}
          style={{ ...wide.style, objectPosition: position }}
        />
      </picture>
    </>
  );
}
