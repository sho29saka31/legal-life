import { NextResponse, type NextRequest } from "next/server";
import { isEdgeRateLimited } from "@/lib/edgeRateLimit";

// メンテナンス中でも、運営者だけがサイトを確認できる仕組み。
// URL に `?viewer=<合言葉>` を付けてアクセスすると、セッション Cookie(ブラウザを閉じると失効)を
// 発行して、同じ URL(viewer を除く)へ移動する。以降は Cookie だけで、メンテナンス表示を通り越せる。
// 合言葉は環境変数 MAINTENANCE_VIEWER_CODE(Worker のシークレット)。未設定のときは、この仕組みは無効。
// Cookie には合言葉そのものではなく、合言葉を鍵にした HMAC-SHA256 を入れる(Cookie が漏れても合言葉は分からない)。
// 照合はどちらも定数時間で行う。合言葉を変えると、発行済みの Cookie は自動で無効になる。
export const COOKIE = "maint-viewer";
const LABEL = "maint-viewer:v1";

function code(): string {
  return process.env.MAINTENANCE_VIEWER_CODE ?? "";
}

const enc = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 2つの文字列を、長さ以外の情報が時間に出ないように比べる。 */
export function timingSafeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Cookie に入れる値(合言葉を鍵にした HMAC)。 */
export async function viewerToken(secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(LABEL));
  return toBase64Url(new Uint8Array(sig));
}

/** `?viewer=` が正しいとき、Cookie を発行して viewer を除いた URL へ移動させる。違えば null。 */
export async function maintenanceViewerRedirect(request: NextRequest): Promise<NextResponse | null> {
  const c = code();
  const given = request.nextUrl.searchParams.get("viewer");
  if (!c || given === null) return null;
  // 合言葉の総当たりを防ぐため、同じ接続元からの試行は 1 分に 5 回まで(超えたら、合っていても通さない)
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  if (await isEdgeRateLimited("VIEWER_LIMITER", `viewer:${ip}`)) return null;
  if (!timingSafeEqual(given, c)) return null;
  const url = request.nextUrl.clone();
  url.searchParams.delete("viewer");
  const res = NextResponse.redirect(url);
  res.cookies.set(COOKIE, await viewerToken(c), { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/" });
  return res;
}

/** Cookie の値が正しい合言葉の HMAC か。 */
export async function isViewerCookieValue(got: string | undefined): Promise<boolean> {
  const c = code();
  if (!c || !got) return false;
  return timingSafeEqual(got, await viewerToken(c));
}

/** 合言葉の Cookie を持っているか(メンテナンス表示を通り越してよいか)。 */
export function isMaintenanceViewer(request: NextRequest): Promise<boolean> {
  return isViewerCookieValue(request.cookies.get(COOKIE)?.value);
}

