import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 대본 분석기",
  description: "AI가 대본을 분석하여 장면별 이미지 프롬프트를 생성합니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons"
        />
      </head>
      <body className="bg-background-light text-text-main-light min-h-screen flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
