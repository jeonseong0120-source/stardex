import type { Metadata } from "next";
import "./globals.css";
import GalleryEnhancer from "./gallery-enhancer";

export const metadata: Metadata = {
  metadataBase: new URL("https://stardex.jeonseong0120.workers.dev"),
  title: "STARDEX — Digital Card Collection",
  description: "좋아하는 크리에이터의 장면을 수집하는 디지털 카드 컬렉션.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "STARDEX",
    title: "STARDEX — Digital Card Collection",
    description: "카드를 개봉하고, 수집하고, 전시하고, 교환하는 디지털 카드 컬렉션.",
    images: [{ url: "/booster-box-product-render-v1.png", width: 1200, height: 1200, alt: "STARDEX 카드 컬렉션 팩" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "STARDEX — Digital Card Collection",
    description: "카드를 개봉하고, 수집하고, 전시하고, 교환하는 디지털 카드 컬렉션.",
    images: ["/booster-box-product-render-v1.png"],
  },
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}<GalleryEnhancer /></body>
    </html>
  );
}
