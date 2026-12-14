import type { Metadata, Viewport } from "next";
import { Nanum_Myeongjo } from "next/font/google";
import "./globals.css";
import { getLang } from "@/lib/i18n-server";
import { I18nProvider } from "@/components/I18nProvider";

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

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`h-full antialiased ${myeongjo.variable}`}>
      <body className="min-h-full">
        <I18nProvider lang={lang}>{children}</I18nProvider>
      </body>
    </html>
  );
}
