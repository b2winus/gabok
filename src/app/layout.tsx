import type { Metadata, Viewport } from "next";
import { Nanum_Myeongjo } from "next/font/google";
import "./globals.css";

const myeongjo = Nanum_Myeongjo({
  weight: ["400", "700", "800"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
  variable: "--font-myeongjo",
});

export const metadata: Metadata = {
  title: "가복청년",
  description: "보성교회 가복청년 예배·말씀·소식",
  appleWebApp: { capable: true, title: "가복청년", statusBarStyle: "default" },
  openGraph: {
    title: "가복청년",
    description: "이번 주 예배와 말씀, 소식을 확인하세요",
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1f5a4e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${myeongjo.variable}`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
