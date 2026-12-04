// auth アプリの URL。ブラウザ側(リンク・fetch)で使うため、ビルド時に埋め込む NEXT_PUBLIC_AUTH_BASE_URL で切り替える。
// 未設定なら本番。staging をビルドするときは auth の staging の URL を設定する(サーバー側は AUTH_BASE_URL。lib/server/session.ts)。
export const AUTH_APP_URL = (process.env.NEXT_PUBLIC_AUTH_BASE_URL || "https://auth.saka2931.jp").replace(/\/+$/, "");
