"use client";

import { useEffect, useState } from "react";
import { IconChevronUp } from "@/components/icons";

// 旧important.jsの「TOPに戻るボタン」相当
export default function ScrollTopButton() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 300);
    // ページ内アンカー経由でロード直後から
    // 既に300pxを超えてスクロールされた位置に着地した場合、以降ユーザーが
    // 一切スクロールしなければ scroll イベントが一度も発火せず、
    // ボタンが表示されないままになる。マウント時点の位置を即座に反映する。
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      aria-label="トップへ戻る"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`fixed z-9999 right-[10px] sm:right-5 bottom-5 w-[45px] h-[45px] sm:w-[50px] sm:h-[50px] rounded-full bg-primary text-white shadow-lg flex items-center justify-center text-lg transition-all duration-300 ${
        show ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-5"
      }`}
    >
      <IconChevronUp className="w-6 h-6" aria-hidden="true" />
    </button>
  );
}
