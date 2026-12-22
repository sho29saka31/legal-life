"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ComponentType, SVGProps } from "react";
import { requireAuth } from "@/lib/auth/requireAuth";
import { getDisplayName } from "@/lib/auth/profile";
import { IconCheck, IconChat, IconBook, IconSearch, IconNewspaper } from "@/components/icons";
import PopupLink from "@/components/PopupLink";
import { AUTH_APP_URL } from "@/lib/authUrl";

// href: null の項目は /content と同様、正式公開前の機能として
// 遷移させず「準備中」ポップアップを表示する(PopupLink)。
const FEATURES: { href: string | null; icon: ComponentType<SVGProps<SVGSVGElement>>; title: string; desc: string }[] = [
  { href: "/content/chat", icon: IconChat, title: "チャット", desc: "日本の法令に関する疑問をAIに質問できます" },
  { href: null, icon: IconBook, title: "法令学習", desc: "憲法をはじめとした各種法令をわかりやすく解説しています" },
  { href: "/content/search", icon: IconSearch, title: "法令検索", desc: "e-Govの情報を使って法令を検索できます" },
  { href: null, icon: IconNewspaper, title: "ニュース", desc: "最新の法令に関する話題をお届けします" },
];

export default function WelcomePage() {
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    (async () => {
      await requireAuth();
      setDisplayName(await getDisplayName());
      setChecked(true);
    })();
  }, []);

  // ログアウト後にブラウザの「戻る」でこのページに戻ると、bfcache(back/forward cache)
  // によってJSを再実行せずページがそのまま復元され、requireAuth()の再チェックが
  // 走らないまま表示名等が画面に残り続けることがある。event.persistedを検知したら
  // 強制的にリロードし、認証チェックを必ず再実行させる。
  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  if (!checked) return null;

  return (
    <div className="max-w-[900px] mx-auto px-5 py-14">
      <div className="text-center mb-12">
        <div className="w-16 h-16 rounded-full bg-[#e8f8ee] flex items-center justify-center mx-auto mb-5">
          <IconCheck className="w-8 h-8 text-[#27ae60]" />
        </div>
        <h1 className="text-2xl font-bold mb-2">
          {displayName ? `${displayName} 様、` : ""}メールアドレスの確認が完了しました
        </h1>
        <p className="text-sm text-gray-500">legal&life へようこそ。さっそく以下の機能をご利用いただけます。</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-12">
        {FEATURES.map((f) => {
          const cardClassName =
            "flex items-start gap-4 bg-white border border-[#dadce0] rounded-2xl p-6 shadow-[0_4px_15px_rgba(0,0,0,0.05)] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all";
          const content = (
            <>
              <span className="w-11 h-11 rounded-full bg-[#f0fbfc] flex items-center justify-center shrink-0">
                <f.icon className="w-5 h-5 text-primary-dark" />
              </span>
              <div>
                <p className="font-bold text-sm mb-1">{f.title}</p>
                <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            </>
          );
          return f.href ? (
            <Link key={f.title} href={f.href} className={cardClassName}>
              {content}
            </Link>
          ) : (
            <PopupLink key={f.title} className={cardClassName}>
              {content}
            </PopupLink>
          );
        })}
      </div>

      <div className="text-center">
        <Link
          href="/"
          className="inline-block bg-primary hover:bg-primary-dark text-white font-bold rounded-full px-10 py-3 text-sm transition"
        >
          サイトを利用する
        </Link>
        <div className="mt-4">
          <a href={`${AUTH_APP_URL}/account`} target="_blank" rel="noopener noreferrer" className="text-sm text-primary-dark font-semibold">
            アカウント設定を確認する
          </a>
        </div>
      </div>
    </div>
  );
}
