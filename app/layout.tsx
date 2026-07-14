import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "로딩 낚시터",
  description:
    "AI가 코드를 짓는 3~5분, 개발자는 꿈속 낚시터로. 개발 꿀팁을 낚아 도감을 채우는 힐링 픽셀 낚시 게임.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
