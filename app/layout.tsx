import type { Metadata } from "next";
import { BIZ_UDGothic } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AccessLogger from "@/components/AccessLogger";
import AuthSessionWatcher from "@/components/AuthSessionWatcher";
import ScrollTopButton from "@/components/ScrollTopButton";
import MaintenancePopup from "@/components/MaintenancePopup";
import CookieBanner from "@/components/CookieBanner";
import { getImportantAnnouncements } from "@/lib/announcements";
import "./globals.css";
import AgeNotice from "@/components/AgeNotice";

// 以前は 4.5MB の ttf を丸ごと配信していたため、初回表示が重かった。
// Google Fonts 版をビルド時に自サイトへ取り込み(表示のときに Google へは通信しない)、文字の範囲ごとに分割した woff2 を
// ページで使う文字の分だけ読み込ませる。日本語フォントは事前読み込み(preload)できないため false にする。
// 見た目を変えないよう、これまでどおり太字(700)だけを使う。
const bizUDGothic = BIZ_UDGothic({
  weight: "700",
  subsets: ["latin"],
  preload: false,
  variable: "--font-biz-ud-gothic",
  display: "swap",
});

// ヘッダー直下の重要なお知らせ(管理画面から追加)を反映するため、
// レイアウト全体を毎回動的にせず、60秒ごとに再検証する(ISR)。
export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://legal-life.saka2931.jp"),
  title: { default: "legal&life | 法令の学習・検索・相談サイト", template: "%s | legal&life" },
  description:
    "legal&lifeは、日本の法令をだれでも調べて学べる法令学習・検索サイトです。e-Gov法令APIによる法令検索、AIチャットでの相談、法令学習コンテンツを通じて、法知識の不足による不利益を防ぐことを目指しています。",
  applicationName: "legal&life",
  keywords: ["法令検索", "法律", "法令学習", "日本国憲法", "e-Gov法令API", "AIチャット", "法律相談", "legal&life"],
  verification: {
    // Vercelドメイン移行に伴うSearch Console再確認用の値のみを使用する。
    google: "Cd5Qt9qv8B4IZtsMqdvPt8tDfUoGh0ueLpghxhEsTSE",
  },
  icons: {
    icon: "/assets/images/favicon.png",
    apple: "/assets/images/favicon.png",
  },
  // 各ページはlib/seo.tsのpageMetadata()でopenGraph/twitterを丸ごと上書きするため、
  // ここはmetadataを持たないページ(アカウント系など)向けの既定値。
  openGraph: {
    siteName: "legal&life",
    locale: "ja_JP",
    type: "website",
    // share.png はSNS等でシェアされた際のプレビュー画像用アセット(325x300)
    images: [{ url: "/assets/images/share.png", width: 325, height: 300, alt: "legal&life ロゴ" }],
  },
  twitter: { card: "summary", images: ["/assets/images/share.png"] },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const importantAnnouncements = await getImportantAnnouncements(2);

  return (
    <html lang="ja" className={bizUDGothic.variable}>
      <body className="font-sans">
        <script
          type="application/ld+json"
          // 検索エンジン向けの構造化データ(WebSite)。内容は固定値のみ
          dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "legal&life", url: (process.env.NEXT_PUBLIC_SITE_URL || "https://legal-life.saka2931.jp"), inLanguage: "ja" }) }}
        />
        <div id="header"><Header importantAnnouncements={importantAnnouncements} /></div>
        <main>{children}</main>
        <AgeNotice />
        <div id="footer"><Footer /></div>
        <AccessLogger />
        <AuthSessionWatcher />
        <ScrollTopButton />
        <MaintenancePopup />
        <CookieBanner />
      </body>
    </html>
  );
}
