# Environment（legal&life）

Cloudflare Workers（`@opennextjs/cloudflare`）で動く。設定は `wrangler.jsonc`（バインディング・`vars`）と、Worker のシークレット（`wrangler secret put <名前>`。値はリポジトリに置かない。`.dev.vars`・`.env*` は Git 管理外）。`NEXT_PUBLIC_` で始まる変数はビルド時にコードへ埋め込まれるため、ビルドする環境に設定する。

| 名前 | 種類 | 用途 | 必須 |
| --- | --- | --- | --- |
| `HYPERDRIVE` | バインディング（Hyperdrive） | `saka2931-service`（Neon）への接続。利用者ごとのデータを扱うため**キャッシュ無効**の設定。`lib/server/db.ts` | ○ |
| `INFRA` | バインディング（Hyperdrive） | `saka2931-infra`（Neon）への接続。お知らせ・機能フラグ（緊急メンテナンス含む）の読み取り専用（`anon` ロール） | ○ |
| `GEMINI_API_KEY` | シークレット | Gemini API（サーバー専用、`/api/chat`のみで参照） | ○ |
| `MAINTENANCE_VIEWER_CODE` | シークレット | 緊急メンテナンス中に運営者がサイトを確認するための合言葉（`?viewer=<合言葉>`、`lib/maintenance-viewer.ts`）。正式公開前の学習・ニュース（`/content/study`・`/content/news`）も、この合言葉で開いた人だけが見られる。未設定ならこの仕組みは無効（学習・ニュースは誰にも見えない） | — |
| `AUTH_BASE_URL` | 変数 | ログイン状態を問い合わせる auth のURL（`lib/server/session.ts`）。未設定時は `https://auth.saka2931.jp`。staging は `wrangler.jsonc` で auth の staging を指定 | — |
| `ENVIRONMENT` | 変数 | `wrangler.jsonc` の staging にだけ `staging` を設定（コードからは参照していない） | — |
| `NEXT_PUBLIC_SITE_URL` | ビルド時 | サイトの本番URL(メタデータ・サイトマップ・robots生成に使用)。`https://legal-life.saka2931.jp`。未設定時は同URLにフォールバック | ○ |
| `NEXT_PUBLIC_AUTH_BASE_URL` | ビルド時 | 画面のリンクとブラウザからの fetch が向く auth のURL（`lib/authUrl.ts`）。未設定時は `https://auth.saka2931.jp`。staging をビルドするときは auth の staging（サーバー側の `AUTH_BASE_URL` と同じ値）を設定する | staging のみ |
| `NEXT_PUBLIC_GTM_CONTAINER_ID` | ビルド時 | Google Tag ManagerのコンテナID。未設定時はGTM自体を読み込まない | ○ |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | ビルド時 | GA4測定ID。Cookie拒否時の既存GA Cookie削除にのみ使用 | ○ |

○ = 必須（コードが参照している変数は上表と、下のローカル開発用の2つのみ）

### ローカル開発（`next dev`）

`next dev` では Cloudflare のバインディングが無いため、`lib/server/db.ts` は次の変数で接続する（`.env.local` などに設定。値はGitHubに置かない）。

| 名前 | 用途 |
| --- | --- |
| `LOCAL_DATABASE_URL` | `HYPERDRIVE` の代わり（`saka2931-service` の接続文字列） |
| `LOCAL_INFRA_DATABASE_URL` | `INFRA` の代わり（`saka2931-infra` の接続文字列） |

## 関連する外部サービスプロジェクト

| サービス | プロジェクト/ID | 用途 |
|---|---|---|
| Neon | `saka2931-service`(`legal_life`スキーマ、Sporive・authと共有) | アプリ本体データ。本番は production ブランチ、staging は dev ブランチ（`wrangler.jsonc` のコメント） |
| Neon | `saka2931-infra`(読み取り専用) | 機能フラグ・お知らせ |
| Cloudflare Workers | `legal-life`（staging は `legal-life-staging`） | ホスティング(`legal-life.saka2931.jp`。staging は workers.dev) |
| Cloudflare Hyperdrive | `HYPERDRIVE` / `INFRA`（本番・staging で別のID） | Neon への接続 |
| auth | `auth.saka2931.jp` | ログイン・アカウント管理(legal-lifeから転送)、ログイン状態の確認 |

## 削除済みの環境変数（ダッシュボードに残っていても動作に影響しない）

| 変数名 | 削除理由 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `NEXT_PUBLIC_INFRA_SUPABASE_URL` / `NEXT_PUBLIC_INFRA_SUPABASE_ANON_KEY` | データベースを Supabase から Neon（Hyperdrive 経由）へ移したため（2026-11） |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | ログイン関連がauthアプリへ移ったため（設定先はauth） |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | お問い合わせの受付・通知がserviceへ、会員向け通知メールは機能ごと削除したため |
| `SITE_URL` | メール本文のリンク生成が不要になったため |

## データベース側で設定する項目（コードでは管理しない）

認証まわりの設定は **authアプリのための設定** で、`saka2931-service` 共有のためlegal-life単独で変更しない。legal-lifeが依存するのは、`legal_life`・`auth_app` スキーマへの `anon`/`authenticated` の権限（GRANT）と RLS、`chat_history` の日次削除。

詳細は [User Guide](User-Guide.md) を参照。
