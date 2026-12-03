// ブラウザ/OS/位置情報の判定ロジック。以前は lib/auth/utils.ts・lib/deviceInfo.ts・
// components/AccessLogger.tsx(2026-12-03 に廃止)の3箇所にほぼ同一の実装が重複しており、ラベル表記が
// 微妙に食い違っていた(例: "Chrome" vs "Google Chrome")。ここに一本化する。

export type UAInfo = { browser: string; os: string; device: string };

export function parseUA(): UAInfo {
  const ua = navigator.userAgent;
  let browser = "その他";
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("OPR/") || ua.includes("Opera")) browser = "Opera";
  else if (ua.includes("Chrome/")) browser = "Google Chrome";
  else if (ua.includes("Firefox/")) browser = "Mozilla Firefox";
  else if (ua.includes("Safari/")) browser = "Safari";

  let os = "その他";
  if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Mac OS X")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";

  const device = /Mobi|Android|iPhone|iPad/i.test(ua) ? "スマートフォン/タブレット" : "PC";
  return { browser, os, device };
}
