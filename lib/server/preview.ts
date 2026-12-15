import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { COOKIE, isViewerCookieValue } from "@/lib/maintenance-viewer";

/**
 * 正式公開前のページ(学習・ニュース)を、合言葉の Cookie を持つ人だけに見せる。
 * 持っていなければ 404 にして、ページがあることも分からないようにする。
 * Cookie は URL に `?viewer=<合言葉>` を付けて開くと proxy.ts が発行する(lib/maintenance-viewer.ts)。
 * 各ページの先頭で呼ぶ(layout で呼ぶと、並行して描画された page の本文が 404 の応答に載る)。
 * 正式公開するときは、各ページのこの呼び出しと proxy.ts の判定を消す。
 */
export async function requireViewer(): Promise<void> {
  if (!(await isViewer())) notFound();
}

/** 合言葉の Cookie を持っているか。generateMetadata で使う(持っていなければ題名なども出さない)。 */
export async function isViewer(): Promise<boolean> {
  return isViewerCookieValue((await cookies()).get(COOKIE)?.value);
}
