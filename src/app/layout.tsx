import type { Metadata, Viewport } from "next";
import { Nanum_Gothic, Nanum_Myeongjo, Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";
import "@flaticon/flaticon-uicons/css/regular/rounded.css";
import "./globals.css";
import { getLang } from "@/lib/i18n-server";
import { I18nProvider } from "@/components/I18nProvider";
import { cookies } from "next/headers";
import { pickFamily, pickSize } from "@/lib/display";

const myeongjo = Nanum_Myeongjo({
  weight: ["400", "700", "800"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
  variable: "--font-myeongjo",
});

const nanumGothic = Nanum_Gothic({ weight: ["400", "700", "800"], subsets: ["latin"], preload: false, display: "swap", variable: "--font-nanumgothic" });

// 벵골어 글꼴: 벵골어 글자가 있을 때만 내려받음 (unicode-range)
const bnSans = Noto_Sans_Bengali({ subsets: ["bengali"], weight: ["400", "600", "700"], preload: false, display: "swap", variable: "--font-bn-sans" });
const bnSerif = Noto_Serif_Bengali({ subsets: ["bengali"], weight: ["400", "700"], preload: false, display: "swap", variable: "--font-bn-serif" });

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
  // 홈 화면 웹앱(아이폰)에서 화면 둥근 모서리·홈 막대 높이(safe-area)를 알 수 있게
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  const c = await cookies();
  const fs = pickSize(c.get("fs")?.value);
  const ff = pickFamily(c.get("ff")?.value);
  return (
    <html lang={lang} data-fs={fs} data-ff={ff} className={`h-full antialiased ${myeongjo.variable} ${nanumGothic.variable} ${bnSans.variable} ${bnSerif.variable}`}>
      <body className="min-h-full">
        <I18nProvider lang={lang}>{children}</I18nProvider>
      </body>
    </html>
  );
}
