import { NextResponse, type NextRequest } from "next/server";
import { maintenanceViewerRedirect, isMaintenanceViewer } from "@/lib/maintenance-viewer";
import { isEmergencyMaintenanceActive } from "@/lib/feature-flags";

// 管理画面で「緊急メンテナンスモード」を有効にした場合、静的アセット・API・
// メンテナンスページ自身・クローラー用ファイルを除く全ページを
// /maintenance の内容を HTTP 503 で返す(他アプリのメンテナンス表示と統一)。
// legal-lifeの認証は auth.saka2931.jp(Better Auth)が行い、ここでは(CPU時間の節約のため)
// セッションを扱わず、緊急メンテナンスの判定のみを行う。
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|assets|api|maintenance|robots.txt|sitemap.xml).*)"],
};

export default async function proxy(request: NextRequest) {
  const viewerRedirect = await maintenanceViewerRedirect(request);
  if (viewerRedirect) return viewerRedirect;
  if (await isMaintenanceViewer(request)) return NextResponse.next();
  // 正式公開前のページ(学習・ニュース)は、合言葉の Cookie がなければ 404(存在も分からないようにする)。
  // 各ページも lib/server/preview.ts の requireViewer() で同じ判定をする(二重化)。
  if (/^\/content\/(study|news)(\/|$)/.test(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/_not-found-preview";
    url.search = "";
    return NextResponse.rewrite(url, { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }
  if (await isEmergencyMaintenanceActive()) {
    const url = request.nextUrl.clone();
    url.pathname = "/maintenance";
    url.search = "";
    // 200のままだと外形監視(status)が正常判定し、検索エンジンにも通常ページとして索引される。
    // URLは変えず HTTP 503 + Retry-After で返す(復旧後は同じURLの再読み込みだけで戻る)。
    return NextResponse.rewrite(url, { status: 503, headers: { "Retry-After": "600" } });
  }
  return NextResponse.next();
}
