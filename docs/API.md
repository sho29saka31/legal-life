# API（legal&life）

legal-life自身が公開するRoute Handlerは下表のとおり（`app/api/`）。ログイン・アカウント関連のAPIは auth（`auth.saka2931.jp`）側にある。

| エンドポイント | 認証 | 内容 |
|---|---|---|
| `POST /api/chat` | 不要 | AIチャット（下記） |
| `GET/POST/DELETE /api/chat-history` | 要ログイン | ログイン中の本人のチャット履歴（`legal_life.chat_history`）の取得・追加（最大200件まとめて。未ログイン時の履歴の移行にも使う）・削除（`?id=` で1件、無ければ全件） |
| `GET /api/me` | — | ログイン中なら `{ user: { id } }`。未ログインは401、ログイン済みでも legal-life との連携を許可していなければ403（`link_required`） |
| `POST/GET /api/auth-session` | 要ログイン | この端末を `auth_app.sessions` に登録（POST）／強制ログアウトの指示の確認（GET `?sid=`） |
| `POST /api/access-log` | 不要 | 独自アクセスログを `legal_life.access_logs` に書き込む（イベント種別は `page_view`・`scroll`・`engagement`・`click` のみ、項目の長さを制限） |

「要ログイン」は、auth にログインしていて、かつ legal-life との連携を許可している利用者（`lib/server/session.ts` の `getSessionUser()`）。変更系（POST・DELETE）は同一オリジンからのみ受け付ける（`isSameOrigin()`。Cookie が `.saka2931.jp` 全体に届くため）。

## `POST /api/chat`

Gemini APIを利用した法令に関する対話機能のサーバー側エンドポイント。APIキーはこのRoute Handler経由のみで使用し、クライアントに露出しない。

- 認証：**不要**（ログイン前でもチャットを試せる仕様）。ログイン中はチャット履歴を `/api/chat-history` 経由で `legal_life.chat_history` に保存し、未ログイン時はブラウザのlocalStorageのみに保持する（`app/content/chat/ChatApp.tsx`）
- 機能フラグ：`ai_chat`（`saka2931-infra`の`feature_flags`、`service='legal_life'`）がOFFなら停止（OFF時は503と案内メッセージ）
- 同意：入力内容をAI(Google Gemini)へ送信することへの同意Cookie（`legal_life_ai_consent=1`、`components/AiConsentModal.tsx`）が無ければ403（`code: "ai_consent_required"`）
- 入力：メッセージは最大1000文字（`MAX_INPUT_LEN`）
- レート制限：IP単位で1分あたり10回（インメモリのスライディングウィンドウ）。IPはCloudflareが設定し偽装できない `cf-connecting-ip`。インスタンスごとに状態が分かれるため完全な防御ではなく、単純な連打への抑止力という位置づけ
- 外部呼び出し：`gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` の順（コード内固定。1モデル20秒で打ち切り、429・5xx・タイムアウトのときだけ次へ）。APIキーはURLではなく `x-goog-api-key` ヘッダーで渡す。例外メッセージは内部詳細を返さず汎用メッセージにする

## 公開ページ・メタ

| パス | 内容 |
|---|---|
| `/` `/content` `/content/search` `/content/chat` `/info` `/info/about` `/info/faq` | 公開ページ（sitemapに掲載） |
| `/content/{study,news}` `/plan` `/info/history` | 正式公開前（robotsでDisallow、sitemap非掲載） |
| `/welcome` | 要ログイン（`requireAuth()` が未ログインを authへ転送）。`robots` でDisallow |
| `/maintenance` | メンテナンス表示（503）。緊急メンテナンス時の転送先。稼働状況ページへのリンクあり |
| `/sitemap.xml` `/robots.txt` | 上記の基準で自動生成 |
| 404 / 500 | `not-found.tsx` / `error.tsx` / `global-error.tsx`（共通部品 `ErrorPage`） |

## リダイレクト（互換）

`/law/privacy` `/law/terms` `/law/cookie` `/law/disclaimer` は `https://saka2931.jp/{privacy,terms,cookie,disclaimer}`、`/info/contact` は `https://saka2931.jp/contact` への恒久リダイレクト（308、`permanentRedirect()`）専用ページ。既存のリンク・ブックマーク・検索エンジンのインデックスを生かすために残している（法的文書は service に集約済み）。

## お知らせ（読み取り専用、外部プロジェクト参照）

`/info`・`/info/details/[id]`・ヘッダーバナーは `saka2931-infra` の `service_announcements` テーブル（`services` に `legal_life` を含む行）を、Hyperdrive `INFRA` 経由で `anon` ロールの読み取り専用トランザクションで読み、動的にレンダリングする（`lib/announcements.ts`）。本文はMarkdownを `marked` で変換し、`sanitize-html` でサニタイズして表示する。legal-life側に書き込み用のAPIは存在しない。

## お問い合わせ

legal-life自体にはお問い合わせ用APIを持たない。`saka2931.jp/contact` のフォーム送信APIに集約されており、送信内容は `saka2931-infra` の `contact_inquiries` テーブルに保存される（詳細はserviceリポジトリの [API](https://github.com/sho29saka31/saka2931-service/blob/main/docs/API.md) を参照）。

## 認証との境界

- 未ログインでログイン必須ページへ来た場合、`requireAuth()` が `https://auth.saka2931.jp/login?return_to=<現在のURL>` へ転送する（`return_to` の検証は auth の `resolveReturnTo()`）
- ヘッダーの「アカウント」は `https://auth.saka2931.jp/account` へのリンク
- ログイン状態：サーバーが auth の `GET https://auth.saka2931.jp/api/service-session?service=legal_life` に Cookie を転送して確認（`lib/server/session.ts`。接続先は `AUTH_BASE_URL` で変更可、staging は auth の staging）。失敗時は未ログイン扱い
- 表示名：auth の `GET https://auth.saka2931.jp/api/profile`（`lib/auth/profile.ts`、`credentials: "include"`、失敗時は `null`）
- 端末管理：`AuthSessionWatcher` が `/api/auth-session` 経由で `auth_app.sessions` に自端末を upsert し、60秒ごとに `should_logout` を確認（DBへは本人として `authenticated` ロールで接続し、RLSも効く）

専用のカスタム認証APIは持たず、authアプリの仕様に従う。
