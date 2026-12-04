import type { Metadata, Viewport } from "next";
import { Black_Han_Sans, Noto_Sans_KR } from "next/font/google";
import AuthProvider from "./_components/AuthProvider";
import "./globals.css";

const display = Black_Han_Sans({
  weight: "400",
  variable: "--font-black-han",
  preload: false,
  display: "swap",
});
const body = Noto_Sans_KR({
  weight: ["400", "500", "700", "900"],
  variable: "--font-noto",
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: "아이돌 메이커 | 내가 아이돌로 데뷔한다면?",
  description: "사진 한 장과 질문 5개로, 나만의 K-pop 아이돌 데뷔 프로필과 무대 사진을 만들어 보세요!",
  openGraph: {
    title: "아이돌 메이커 🎤",
    description: "내가 아이돌로 데뷔한다면? 그룹명·포지션·입덕 포인트까지, 나의 데뷔 프로필을 확인해 보세요!",
    type: "website",
    locale: "ko_KR",
  },
};

export const viewport: Viewport = {
  themeColor: "#070A2B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
