# Architecture（legal&life）

## 概要

`legal-life.saka2931.jp` は、法令の学習・相談を身近にすることを目指す法令学習・検索・AIチャットサイト。Next.js(App Router) + TypeScript + Tailwind CSSで構築され、Cloudflare Workers（`@opennextjs/cloudflare`）で動く。データベースは Neon(PostgreSQL)で、Cloudflare Hyperdrive 経由でサーバー側だけが接続する。**ログイン・アカウント管理は `auth.saka2931.jp` に一元化されており、legal-life自身は認証画面・アカウント画面を持たない。**

## システム構成図（論理）

```
[ブラウザ]
    │
    ▼
Next.js (Cloudflare Workers / OpenNext, App Router)
    │  proxy.ts … 緊急メンテナンス時のみ全ページを /maintenance の内容で返す（rewrite・HTTP 503）
    │
    ├── /                  トップ(ホーム)
    ├── /content/search    e-Gov法令API連携の法令検索 (公開)
    ├── /content/chat      AIチャット (公開。送信前にAIへの送信の同意が必要)
    ├── /content/{study,news}  学習・ニュース (正式公開前。ナビからは「準備中」ポップアップ)
    ├── /api/chat          Gemini API連携 (サーバー側のみ。未認証でも呼べる、IP単位レート制限)
    ├── /api/chat-history  チャット履歴の読み書き (要ログイン)
    ├── /api/me            ログイン中の利用者の確認 (requireAuth・チャット画面が使う)
    ├── /api/auth-session  この端末を auth_app.sessions に登録・強制ログアウトの確認 (要ログイン)
    ├── /api/access-log    独自アクセスログの書き込み (未ログインでも可、同一オリジンのみ)
    ├── /info, /info/details/[id]  お知らせ (saka2931-infra参照、動的)
    ├── /info/{about,faq,history,map}  サイト概要・FAQ・沿革・サイトマップ
    ├── /law/*, /info/contact  → https://saka2931.jp の同名ページへリダイレクト (308)
    ├── /plan, /welcome    料金・ウェルカム (/welcome のみ要ログイン)
    ├── /maintenance       メンテナンス表示 (503)
    ├── 404 / 500          not-found.tsx / error.tsx / global-error.tsx
    │
    ├── アカウント操作 ──▶ https://auth.saka2931.jp/account など (ヘッダーのリンクで遷移)
    │
    ├── ログイン状態の確認 (lib/server/session.ts)
    │     Cookie(.saka2931.jp、auth が発行)をそのまま auth の /api/service-session に転送して確認。
    │     legal-life はセッションの秘密鍵を持たない
    │
    └── Neon Postgres (saka2931-service, schema=legal_life) ── Hyperdrive バインディング HYPERDRIVE
          ├─ 各クエリは set local role authenticated / anon のトランザクションで実行 (RLSがそのまま効く)
          ├─ access_logs / chat_history (legal_life)、sessions (auth_app)
          ├─ 保持期間: access_logs(90日)・chat_history(90日) の日次削除(status の Cron)
          └─ RLS: maintenance_lockdown (緊急メンテナンス時に anon/authenticated を拒否)

他システムとの連携:
   auth.saka2931.jp ── ログイン/登録/MFA/パスキー/アカウント削除、セッション確認 (/api/service-session)、表示名 (GET /api/profile)
   saka2931-infra (Neon、読み取り専用) ── Hyperdrive バインディング INFRA、anon ロール・read only
     ├─ feature_flags         (緊急メンテナンス・ai_chat)
     └─ service_announcements (お知らせ)
   saka2931.jp (service) ── プライバシーポリシー・利用規約・Cookie・免責・お問い合わせ
   status.saka2931.jp  ── 稼働状況ページ (500/メンテナンス画面からリンク)
```

## 主要な設計判断

- **saka2931-serviceのデータベースをSporive・authと共有**：`legal_life`スキーマで論理分離。RLS + スキーマ単位のGRANTで越境アクセスを防止（GRANT漏れは過去に障害化した実績があるため、新規スキーマ作成時は必ずセットで発行する。`service_role`への付与も必要）
- **認証はauthアプリに委譲**：legal-lifeが持つのは「ログイン状態を auth に問い合わせる」（`lib/server/session.ts`。auth の `/api/service-session?service=legal_life` に Cookie を転送し、利用者と「legal-life との連携を本人が許可しているか」を受け取る。許可していない利用者はログイン済みでも利用者として扱わない）と、「未ログインなら auth へ `return_to` 付きで転送」（`lib/auth/requireAuth.ts`。`/api/me` が 401/403 なら転送）だけ。表示名は `lib/auth/profile.ts` が auth の `/api/profile` を `credentials: "include"` で呼んで読み取る（[ADR](ADR.md) ADR-010）
- **SSO**：CookieドメインはSporive・authと同一の`.saka2931.jp`。auth が発行したセッションCookieを、legal-life のサーバーが auth に問い合わせて検証する
- **認証状態の判定はRoute Handler**：`/api/me`・`/api/chat-history`・`/api/auth-session` がリクエストごとに auth へ問い合わせる。proxy ではセッションを扱わない（CPU時間の節約）。ログイン必須ページは現在 `/welcome` のみで、`requireAuth()` が未ログインを auth へ転送する
- **proxy（旧middleware）は緊急メンテナンスの判定のみ**：有効化されると、静的アセット・`/api`・`/admin`・`/maintenance`・`robots.txt`・`sitemap.xml` 以外の全ページについて、URLを変えずに `/maintenance` の内容をHTTP 503（`Retry-After: 600`）で返す（200のままだと外形監視が正常と判定するため）。稼働状況ページ（status）には「legal-lifeの緊急メンテナンス」が自動で出入りする。判定に失敗した場合は「止めない」側に倒れる（フェイルオープン）。運営者は `?viewer=<合言葉>` を付けて開くと、ブラウザを閉じるまで有効なCookieが発行され、メンテナンス中もサイトを確認できる（`lib/maintenance-viewer.ts`。合言葉は `MAINTENANCE_VIEWER_CODE`、未設定なら無効）
- **緊急メンテナンスの二重化**：ページ転送に加え、`saka2931-service` のRLS（`maintenance_lockdown`）が anon/authenticated の直接アクセスを拒否する。管理者（`legal_life.is_admin()`）とservice_roleは対象外（[ADR](ADR.md) ADR-011）
- **端末管理**：`AuthSessionWatcher` が `/api/auth-session` 経由で `auth_app.sessions` にこの端末を登録し、60秒ごとに強制ログアウトの指示（`should_logout`）を確認する。authの「ログイン中のデバイス」から強制ログアウトされると auth のログイン画面へ送る（旧 `SessionWatcher` の後継）
- **お問い合わせ・プライバシーポリシー・利用規約の集約**：`service.saka2931.jp`に一本化し、`/law/*`・`/info/contact` は互換リダイレクトのみ
- **メール**：アプリ自身からの送信は行わない（会員向け通知メール機能は2026-09-16に削除）。認証メールは auth 側の管理
- **アクセス解析**：GTM経由のGA4（Consent Mode v2連動。[User Guide Pending Actions](User-Guide-Pending-Actions.md)）と、独自のアクセスログ（`components/AccessLogger.tsx` → `/api/access-log` → `legal_life.access_logs`）
- **Geminiモデル名はコード内に固定**：Sporive（`GEMINI_MODEL`環境変数）と異なり、`/api/chat` 内で `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` の順に直接指定（1モデル20秒で打ち切り、429・5xx・タイムアウトのときだけ次のモデルへ）。モデル変更時はコード修正が必要
- **データ保持ポリシー**：`access_logs`（90日）・`chat_history`（90日）は status の Cron（`cron/tasks.ts`）が日次で自動削除。未ログイン時のチャット履歴はブラウザのlocalStorageのみ。アクティビティ履歴・端末情報はauth側（`auth_app`）が管理する
- **RLSのカラム単位保護**：`profiles.role` など、本人が更新できると権限昇格につながるカラムには、行レベルのRLSに加えBEFORE UPDATEトリガーでカラム単位の追加チェックを行う（[ADR](ADR.md) ADR-006）
- **公開INSERTテーブルの上限**：`access_logs` は未認証でもINSERTできるため、列の長さ・jsonbサイズのCHECK制約とIP単位のレート制限トリガーを設ける（[ADR](ADR.md) ADR-009）

## SEO・公開ページ

- 公開対象（`sitemap.ts`）：`/` `/content` `/content/search` `/content/chat` `/info` `/info/about` `/info/faq`。`robots.ts` は `/content/{news,study}` `/plan` `/info/history` `/api` `/welcome` `/maintenance` をDisallow（正式公開前の機能・要ログイン・メンテナンス表示）
- メタデータは `lib/seo.ts`（`pageMetadata()`）で一元化。OGP・Twitterカード・canonicalを全ページで設定（2026-10-04）
- 基準URLは `NEXT_PUBLIC_SITE_URL`（未設定時は `https://legal-life.saka2931.jp`）

## ディレクトリ構成（主要部分）

`src/`ディレクトリを持たず、`app/`がリポジトリ直下にある点がSporive等他リポジトリと異なる。

```
legal-life/
├── proxy.ts                 # 緊急メンテナンス判定（Next 16 の proxy。旧 middleware.ts）
├── wrangler.jsonc           # Cloudflare Workers の設定（Hyperdrive・カスタムドメイン・staging）
├── open-next.config.ts      # OpenNext(Cloudflare) の設定
├── app/
│   ├── content/{study,search,chat,news}/
│   ├── info/{about,contact,details,faq,history,map}/  # お知らせ・サイト概要 (contactはリダイレクト)
│   ├── law/{privacy,terms,cookie,disclaimer}/         # serviceへのリダイレクト
│   ├── plan/, welcome/, maintenance/
│   ├── error.tsx, global-error.tsx, not-found.tsx
│   └── api/{chat,chat-history,me,auth-session,access-log}/  # Route Handler
├── components/                  # Header / Footer / ErrorPage / AuthSessionWatcher / CookieBanner / AiConsentModal ほか
├── lib/
│   ├── server/                  # db(Hyperdrive経由のDB接続) / session(authへのログイン状態の問い合わせ)
│   ├── auth/                    # requireAuth(authへ転送) / profile(authの/api/profile経由)
│   ├── announcements.ts         # お知らせ取得(saka2931-infra参照)
│   ├── feature-flags.ts         # 機能フラグ取得(saka2931-infra参照)
│   ├── lawSearch.ts             # e-Gov法令API連携
│   ├── sanitizeHtml.ts          # お知らせ本文のMarkdown変換(marked)とサニタイズ(sanitize-html)
│   ├── maintenance-viewer.ts    # メンテナンス中の運営者確認用Cookie
│   ├── seo.ts / consent.ts      # メタデータ / Cookie同意・Consent Mode v2
│   └── browserInfo.ts
├── supabase/migrations/         # SQLマイグレーション（手動適用。フォルダ名はSupabase時代のまま）
├── docs/                        # ドキュメント一式
└── data/
```

環境変数は [Environment](ENVIRONMENT.md) を、変更履歴は [CHANGELOG](CHANGELOG.md) を参照。
