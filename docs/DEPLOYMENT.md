# Deployment（legal&life）

## ホスティング

- **Cloudflare Workers**（`@opennextjs/cloudflare` でビルド。設定は `wrangler.jsonc`）
- 本番：Worker `legal-life`、カスタムドメイン `legal-life.saka2931.jp`（`workers_dev`・`preview_urls` は無効）
- 検証用：`env.staging`（Worker `legal-life-staging`、workers.dev のみ。本番のカスタムドメインは引き継がない）。DB は Neon の dev ブランチ向けの Hyperdrive を使い、本番の DB には一切つながない

## コマンド（`package.json`）

| コマンド | 内容 |
|---|---|
| `npm run build:cf` | `opennextjs-cloudflare build`（Workers 用のビルド。成果物は `.open-next/`） |
| `npm run preview:cf` | ビルドして、手元の Workers 環境（wrangler）で動作確認 |
| `npm run deploy:cf` | ビルドして、本番の Worker（`legal-life`）へデプロイ |

## デプロイフロー

1. `origin/main`から作業ブランチを作成
2. 実装・`npm run lint` / `npx tsc --noEmit` / `npm run build` でローカル検証（必要なら `npm run preview:cf`）
3. コミット・push、draft PRを作成
4. 確認が済んだらdraft解除（このリポジトリに GitHub Actions の CI は無い。`.github/` は Dependabot の設定のみ）
5. マージ → 本番へデプロイ。複数PRを順にマージする場合は、衝突が出ないか事前に確認する

## 環境変数の設定

[Environment](ENVIRONMENT.md) 記載のとおり、バインディング・変数は `wrangler.jsonc`、秘密の値は Worker のシークレット（`wrangler secret put <名前>`。staging は `--env staging`）に設定する。`NEXT_PUBLIC_` で始まる変数はビルド時に埋め込まれるため、ビルドする環境に設定してからビルドし直す。

## データベースマイグレーション

データベースは Neon（`saka2931-service` の `legal_life` スキーマ。2026/11/28 に本番を Neon の production ブランチへ切り替え）。マイグレーションSQLは `supabase/migrations/` のファイル名（日時）順に手動で適用する（デプロイでは適用されない）。Sporive・authと同一のデータベースを共有しているため、他のスキーマへ影響しないことを確認してから実行する。DDLは先頭に `set local lock_timeout = '4s';` を付け、ロック待ちで固まらないようにする。

## デプロイ前チェックリスト

- [ ] `npm run lint` / `npx tsc --noEmit` / `npm run build`
- [ ] 新規マイグレーションがあれば`legal_life`スキーマに適用済みか確認
- [ ] カスタムスキーマへの新規テーブル追加時はGRANT文を必ずセットで発行（`anon`/`authenticated`/`service_role`。[Runbook](RUNBOOK.md) 参照）
- [ ] 新規テーブルには緊急メンテナンス用のRLSポリシー `maintenance_lockdown` を付ける（付け忘れるとそのテーブルだけロック対象外。[ADR](ADR.md) ADR-011）
- [ ] 新規のシークレット・変数は Cloudflare 側（本番・staging）に設定済みか確認

## ロールバック

Cloudflare ダッシュボードの Worker の **Deployments** から、直前の正常なバージョンへ戻す（`wrangler rollback` でも可）。DBマイグレーションはロールバックされない点に注意。

## 関連アプリとの順序

- 認証まわり（`return_to`・Cookie・`/api/service-session`・`/api/profile`）の変更は **authアプリ側を先に** デプロイする
- 緊急メンテナンスのDBロックは `saka2931-service` 側のmigrationで管理され、legal-lifeのデプロイとは独立している
