import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "가복청년",
    short_name: "가복청년",
    description: "보성교회 가복청년 예배·말씀·소식",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f5ef",
    theme_color: "#1f5a4e",
    lang: "ko",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
