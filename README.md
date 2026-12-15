# legal&life

`legal-life.saka2931.jp` — 法令の学習・相談を身近にすることを目指す、法令学習・検索・AIチャットサイト。

サイト概要は [`/info/about`](https://legal-life.saka2931.jp/info/about) を参照してください。

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599?logo=postgresql&logoColor=white)](https://neon.tech/)
[![Cloudflare Workers](https://img.shields.io/badge/Deploy-Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)

## ライセンスについて

本リポジトリはソースコードを公開しておりますが、再利用・複製・改変・再配布は許可していません。閲覧のみでの利用に限ります。

This repository provides the source code, but reuse, copying, modification, and redistribution are not permitted. Use is limited to viewing only.

## 主な機能

| 機能 | パス | 状態 |
|---|---|---|
| 法令検索 | `/content/search` | 公開中。e-Gov法令API（APIキー不要）を利用 |
| AIチャット | `/content/chat` | 公開中。Gemini APIを利用（サーバー側 `/api/chat` 経由のみ。APIキーは露出しない）。送信前にAIへの送信の同意が必要 |
| 法令学習 | `/content/study` | 正式公開前。`?viewer=<合言葉>` で開いた人だけ見られる（それ以外は404）。記事は `data/study.ts` |
| ニュース | `/content/news` | 正式公開前。`?viewer=<合言葉>` で開いた人だけ見られる（それ以外は404）。記事は `data/news.ts` |
| お知らせ | `/info` `/info/details/[id]` | 公開中。ヘッダーバナーにも表示 |
| サイト概要・FAQ・沿革 | `/info/about` `/info/faq` `/info/history` | 公開中（沿革は非公開） |
| ウェルカム | `/welcome` | 要ログイン（初回ログイン後の案内） |

正式公開前のページ（法令学習・ニュース）は、サイト内ナビゲーションからは「準備中」ポップアップになり、`robots.txt` でもクロールを抑制している。

### アカウント機能について

**ログイン・新規登録・パスワード再設定・多要素認証（TOTP）・パスキー・ログイン端末の管理・アクティビティ履歴・アカウント削除は、すべて `auth.saka2931.jp` が提供します。** legal-life自身にはアカウント画面がなく、未ログインで要ログインページを開くと `auth.saka2931.jp/login?return_to=<元のURL>` へ転送され、認証後に戻ります。ヘッダーの「アカウント」も auth の `/account` へのリンクです。

## saka2931.jpドメインとの連携

| 連携先 | 内容 |
|---|---|
| `auth.saka2931.jp` | 認証・アカウント管理。`.saka2931.jp` スコープのCookieでセッションを共有（SSO）。ログイン状態はサーバー側が auth の `/api/service-session` に問い合わせて確認。表示名は auth の `GET /api/profile` 経由 |
| `saka2931-infra`（Neon） | `service_announcements`・`feature_flags` を読み取り専用（Hyperdrive `INFRA` 経由、`anon` ロール）で参照 |
| [service](https://github.com/sho29saka31/saka2931-service)（`saka2931.jp`） | プライバシーポリシー・利用規約・Cookie・免責・お問い合わせ（`/law/*` と `/info/contact` は `https://saka2931.jp` の同名ページへリダイレクト） |
| [status](https://github.com/sho29saka31/saka2931-status) | 稼働状況の公開ページ（500・メンテナンス画面からリンク） |
| [Sporive](https://github.com/sho29saka31/Sporive) | 兄弟アプリ。同じ `saka2931-service` データベースを共有（スキーマは `legal_life` / `sporive` / `auth_app` で分離） |

## 運用の仕組み

- **緊急メンテナンス**：有効化すると、全ページ（静的アセット・API・管理画面を除く）について、URLを変えずに `/maintenance` の画面が HTTP 503（`Retry-After: 600`）で返され、稼働状況ページにも自動で反映される。DB側もRLS（`maintenance_lockdown`）で anon/authenticated の直接アクセスを拒否する。管理者とservice_roleは対象外。取得失敗時は止めない（フェイルオープン）。運営者は `?viewer=<合言葉>`（`MAINTENANCE_VIEWER_CODE`）を付けて開くと、メンテナンス中もサイトを確認できる
- **機能フラグ**：`ai_chat` をOFFにすると `/api/chat` が503を返す
- **データ保持**：`chat_history` は90日で、status の Cron（`cron/tasks.ts`）が日次削除（2026-12-03 に180日から短縮）。未ログイン時のチャット履歴はブラウザのlocalStorageのみ
- **エラー画面**：404・500・メンテナンスの専用画面（500とメンテナンスには稼働状況ページへのリンク）

## 技術スタック

- **フレームワーク**: Next.js 16 (App Router) + React 19 + TypeScript 6（型チェックの `npx tsc` は TypeScript 7）（`app/` がリポジトリ直下）。Node 26 系
- **スタイル**: Tailwind CSS v4（`next/font/local` でBIZUDGothicを自己ホスト化）
- **データベース**: Neon（PostgreSQL、`saka2931-service` の `legal_life` スキーマ）。Cloudflare Hyperdrive 経由で、サーバー側（Route Handler）だけが `postgres` で接続する（`lib/server/db.ts`）。ブラウザからDBへ直接はつながない
- **AIチャット**: Gemini API（`gemini-3.5-flash-lite`、応答しないときは `gemini-3.1-flash-lite` に切り替え。サーバー側 `/api/chat`、IP単位のレート制限）
- **法令検索**: e-Gov法令API
- **お知らせ本文のサニタイズ**: `sanitize-html`
- **アクセス解析**: Google Tag Manager経由のGA4（Consent Mode v2対応）のみ（独自のアクセスログは 2026-12-03 に廃止）
- **ホスティング**: Cloudflare Workers（`@opennextjs/cloudflare`、設定は `wrangler.jsonc`）

## ディレクトリ構成

```
legal-life/
├── proxy.ts            # 緊急メンテナンス判定（Next 16 の proxy。旧 middleware.ts）
├── wrangler.jsonc      # Cloudflare Workers の設定（Hyperdrive・ドメイン・staging）
├── app/                # ページ・Route Handler（content / info / law / plan / welcome / maintenance / api/{chat,chat-history,me,auth-session}）
├── components/         # Header・Footer・ErrorPage・AuthSessionWatcher・CookieBanner・AiConsentModal ほか
├── lib/                # server(db・session) / auth(requireAuth・profile) / announcements / feature-flags / maintenance-viewer / lawSearch / seo ほか
├── supabase/migrations/# SQLマイグレーション（日時順に手動適用。フォルダ名はSupabase時代のまま）
├── docs/               # ドキュメント一式
└── data/               # FAQなどの静的データ
```

## 開発

```bash
npm install
touch .env.local   # 値は docs/ENVIRONMENT.md を参照（サンプルファイルはGitHubに置かない方針）
npm run dev                        # http://localhost:3000
```

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run preview:cf   # Cloudflare Workers の環境（wrangler）で動作確認
```

ローカルの `next dev` では Hyperdrive が無いため、DBへは `LOCAL_DATABASE_URL`・`LOCAL_INFRA_DATABASE_URL` で接続します。ログインは `auth.saka2931.jp` に転送されます。Cookieのドメインが `.saka2931.jp` のため、ローカル開発ではログイン状態を再現できません（本番/staging 環境で確認）。外部サービスの設定は [docs/User-Guide.md](docs/User-Guide.md)、デプロイは [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) を参照してください。

## ドキュメント

ドキュメントはGitHub Wikiではなく `docs/` で管理している（目次は [docs/Home.md](docs/Home.md)）。このリポジトリは公開しているため、秘密の値や内部専用の情報はコード・docsに置かない。

| ドキュメント | 内容 |
|---|---|
| [docs/Home.md](docs/Home.md) | 目次・目的別ガイド |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | システム構成・設計判断・SEO |
| [docs/API.md](docs/API.md) | Route Handler（`/api/*`）・公開ページ・認証との境界 |
| [docs/ADR.md](docs/ADR.md) | 設計判断の記録 |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | 変更履歴 |
| [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) | 環境変数・関連外部サービス |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | デプロイ・マイグレーション・ロールバック |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | 障害・トラブル対応 |
| [docs/User-Guide.md](docs/User-Guide.md) | ダッシュボード設定など、ユーザー自身の操作が必要な項目 |

## 既知の問題

- Webアクセシビリティ: ハンバーガーメニュー表示時に、背後の要素にTabキーが反応してしまう問題を調査中（[docs/User-Guide-Known-Issues.md](docs/User-Guide-Known-Issues.md)）
