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

const SITE_URL = "https://kg-kyg-deploy.web.app";
const SHARE_TITLE = "아이돌 메이커 🎤 내가 아이돌로 데뷔한다면?";
const SHARE_DESC = "사진 1장 + 질문 5개로 만드는 나의 K-pop 데뷔 프로필! 그룹명·포지션·입덕 포인트와 무대 사진까지 확인해 보세요.";

// 공유 썸네일: app/opengraph-image.jpg · app/twitter-image.jpg (scripts/make-og.mjs 로 생성) 를 Next 가 자동으로 연결해요
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "아이돌 메이커 | 내가 아이돌로 데뷔한다면?",
  description: "사진 한 장과 질문 5개로, 나만의 K-pop 아이돌 데뷔 프로필과 무대 사진을 만들어 보세요!",
  applicationName: "아이돌 메이커",
  alternates: { canonical: "/" },
  openGraph: {
    title: SHARE_TITLE,
    description: SHARE_DESC,
    url: "/",
    siteName: "아이돌 메이커",
    type: "website",
    locale: "ko_KR",
  },
  twitter: {
    card: "summary_large_image",
    title: SHARE_TITLE,
    description: SHARE_DESC,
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
