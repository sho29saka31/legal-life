export type AuthUser = { id: string; email: string; name: string };

// ログイン・サインアップ・パスワードリセット・MFA等はすべて auth.saka2931.jp
// に一元化されているため、未ログインを検知したらそちらへ return_to 付きで
// リダイレクトする。
const AUTH_APP_URL = "https://auth.saka2931.jp";

/**
 * ログイン中の利用者を返す。未ログインなら auth のログイン画面へ、ログイン済みでも legal-life との連携を
 * 許可していなければ auth の連携画面へ移動し、解決しない。
 * (連携未許可の人をログイン画面へ送ると、auth はログイン済みなのですぐ return_to へ戻し、往復し続けるため)
 */
export async function requireAuth(): Promise<AuthUser> {
  const res = await fetch("/api/me", { credentials: "include", cache: "no-store" }).catch(() => null);
  if (res?.ok) return ((await res.json()) as { user: AuthUser }).user;
  const returnTo = `${location.origin}${location.pathname}${location.search}`;
  const linkRequired = res?.status === 403 && ((await res.json().catch(() => null)) as { error?: string } | null)?.error === "link_required";
  const target = linkRequired ? `${AUTH_APP_URL}/link?service=legal_life&return_to=` : `${AUTH_APP_URL}/login?return_to=`;
  window.location.replace(`${target}${encodeURIComponent(returnTo)}`);
  return new Promise<AuthUser>(() => {});
}
