import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "await 낚시터",
  description:
    "AI가 코드를 짓는 동안, 개발 꿀팁을 낚아 올리는 힐링 픽셀아트 낚시터. 나쁜 습관은 놓아주세요.",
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
