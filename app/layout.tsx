import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_TITLE = "AI 단톡방 — GPT · Claude · Gemini 토론 → 진행자 정리";
const SITE_DESCRIPTION =
  "토론 주제를 던지면 GPT(실용·구체안) · Claude(분석·구조) · Gemini(비판·반박)가 라운드별로 토론하고, 진행자가 핵심 결론·리스크·다음 행동을 정리합니다. 요약은 한 번에 복사해 피클에 던져 바로 실행할 수 있어요.";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "AI 단톡방",
  keywords: ["AI", "토론", "단톡방", "Roundtable", "OpenRouter", "GPT", "Claude", "Gemini"],
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    locale: "ko_KR",
    siteName: "AI 단톡방",
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0F",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="min-h-dvh bg-canvas text-zinc-100">
        <div aria-hidden className="app-ambient pointer-events-none fixed inset-0 -z-10" />
        {children}
      </body>
    </html>
  );
}
