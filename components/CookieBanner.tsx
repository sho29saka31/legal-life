"use client";

import { useEffect, useRef, useState } from "react";
import { acceptCookies, denyConsent, getCookie, grantConsent, initConsentDefaults, rejectCookies } from "@/lib/consent";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // window.gtag はここで初期化しないと未定義のままgrantConsent/denyConsentが
    // 呼ばれてクラッシュする(cookie_consentが既に保存されているリピーター訪問時に必ず発生)。
    initConsentDefaults();
    const consent = getCookie("cookie_consent");
    if (!consent) {
      const t = setTimeout(() => setVisible(true), 500);
      return () => clearTimeout(t);
    } else if (consent === "accepted") {
      grantConsent();
    } else {
      denyConsent();
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    // Cookieはタブ間で即座に共有されるが、localStorageのstorageイベントと違って
    // 変更を他タブへ通知する仕組みがない。そのため、同時に開いた別タブで既に
    // 同意/拒否が行われていても、このタブのバナーは表示されたままになり、
    // ここで反対のボタンを押すと直前の同意/拒否が上書きされてしまう
    // (例: タブAで「同意する」→タブBのバナーがまだ出ていて「拒否する」を押すと、
    // 直前の同意が拒否に上書きされ、GAのCookieも削除される)。
    // タブがフォアグラウンドに戻ったタイミングでCookieを再確認し、既に他タブで
    // 同意/拒否済みならこのタブのバナーも閉じて状態を合わせる。
    const recheck = () => {
      if (document.visibilityState !== "visible") return;
      const consent = getCookie("cookie_consent");
      if (!consent) return;
      if (consent === "accepted") grantConsent();
      else denyConsent();
      setVisible(false);
    };
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("focus", recheck);
    return () => {
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("focus", recheck);
    };
  }, [visible]);

  // バナーが出ている間は、ページの下に、バナーの高さの余白を足す(フッターがバナーの下に隠れて、見えなくなるのを防ぐ)
  useEffect(() => {
    const el = bannerRef.current;
    if (!visible || !el) return;
    const apply = () => {
      document.body.style.paddingBottom = `${el.offsetHeight}px`;
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.body.style.paddingBottom = "";
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div ref={bannerRef} className="fixed bottom-0 left-0 right-0 w-full max-w-[100vw] box-border bg-slate-800/95 backdrop-blur-sm text-white p-4 sm:p-5 shadow-[0_-2px_15px_rgba(0,0,0,0.3)] z-2147483647 max-h-screen">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5">
        <p className="text-[13px] sm:text-sm leading-relaxed flex-1 m-0">
          本サイトでは、アクセス解析およびサービス向上のためにCookieを使用しています。
          「同意する」をクリックすることで、Google Analytics等の外部サービスによるデータ処理に同意したものとみなされます。
          詳細は<a href="https://saka2931.jp/privacy#section5" target="_blank" rel="noopener noreferrer" className="text-sky-400 underline">外部サービスの利用とデータ提供</a>
          および<a href="https://saka2931.jp/cookie" target="_blank" rel="noopener noreferrer" className="text-sky-400 underline">クッキーポリシー</a>をご確認ください。
        </p>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2.5 sm:items-center">
          <button
            id="cookie-accept"
            className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-bold text-sm rounded-md px-6 py-3"
            onClick={() => {
              acceptCookies();
              setVisible(false);
            }}
          >
            同意する
          </button>
          <button
            id="cookie-reject"
            className="w-full sm:w-auto bg-gray-500 hover:bg-gray-600 text-white font-bold text-sm rounded-md px-6 py-3"
            onClick={() => {
              rejectCookies();
              setVisible(false);
            }}
          >
            拒否する
          </button>
          <a href="https://saka2931.jp/cookie" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto text-center border border-white text-white text-sm rounded-md px-6 py-3">
            詳細を見る
          </a>
        </div>
      </div>
    </div>
  );
}
