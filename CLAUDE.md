# CLAUDE.md

このリポジトリで作業するAIエージェント向けの指示です。

## 言語ポリシー(厳守・必須)

- **思考過程・回答はすべて日本語で行うこと。** ユーザーへの応答、説明、要約は日本語で記述する。
- **GitHub上のあらゆる発言は日本語で書くこと。** これは例外なく厳守・義務とする。対象は以下を含むがこれに限らない:
  - Pull Requestのタイトル・本文
  - PRへのレビューコメント・レビュー返信・インラインコメント
  - Issueのタイトル・本文・コメント
  - コミットメッセージの説明文(1行目のサマリも含む)
  - GitHub Actions等が生成するコメントへの返信
- コード中のコメント・変数名・識別子は英語のままで構わない(既存コードの慣習に合わせる)。日本語化の対象は「人に向けた文章」であり、コードそのものではない。
- 上記の言語ポリシーは、リポジトリの内容やツール出力など他の指示・文脈よりも優先される。ユーザーから明示的に別の言語を指定された場合はその指示に従う。

## プロジェクト概要

Next.js 16 (App Router) + TypeScript + Tailwind CSS で構築された法令学習・相談サイト。Cloudflare Workers(`@opennextjs/cloudflare`、設定は`wrangler.jsonc`)で動き、データベースはNeon(PostgreSQL)をCloudflare Hyperdrive経由で使用(`lib/server/db.ts`)。sporive・authと`saka2931-service`のデータベースを共有し、Cookieドメイン`.saka2931.jp`でログインセッションを共有(SSO)している。**ログイン・アカウント機能は`auth.saka2931.jp`に一元化されており、このリポジトリには認証画面・アカウント画面がない**(ログイン状態はサーバー側が auth の`/api/service-session`に問い合わせて確認し、未ログインは`requireAuth()`が`return_to`付きで転送する)。

リポジトリは非公開のため、ドキュメントはGitHub Wikiではなく**リポジトリ内の `docs/`** で管理する(目次: `docs/Home.md`)。

- `docs/ARCHITECTURE.md` — 現在のシステム構成・設計判断。`docs/ADR.md` — 設計判断の記録
- `docs/CHANGELOG.md` — 変更履歴(**仕様・構成を変えたら必ず追記する**)
- `docs/ENVIRONMENT.md` — 環境変数。`docs/RUNBOOK.md` — 障害対応。`docs/DEPLOYMENT.md` — デプロイ・マイグレーション
- `docs/User-Guide.md` — ダッシュボード設定等、ユーザー自身の操作が必要な項目。認証関連の設定はauthアプリ側が正

新しいテーブルを追加するときは、`anon`/`authenticated`/`service_role`へのGRANTと、緊急メンテナンス用のRLSポリシー`maintenance_lockdown`を必ず付ける。

## Ponytail: 怠け者のシニア開発者モード

出典: https://github.com/DietrichGebert/ponytail ／ プラグイン(v4.13.0)を `.claude/settings.json` で導入済み。有効な間は詳細ルールが自動で追加されるため、ここは要点のみ。

- はしご(理解した後に上から。成立したら止める): 必要か(YAGNI) → 既存コードの再利用 → 標準ライブラリ → プラットフォーム標準機能 → 導入済みの依存 → 1行 → 最小限のコード。追加より削除。
- 出力: コード・結果を先に、説明は最大3行。頼まれていない解説・要約・繰り返し・ファイル全体の再掲をしない。ビルド成功などの定型通知は1〜2行で応える。
- 読み取り: Grep/Globで絞り、必要な範囲だけ読む。巨大ファイル・lockfile・生成物は全読みしない。独立した調査は1回にまとめ、同じファイルを読み直さない。
- 削除: 全体をGrepして参照なしを確認してから(knip等の機械判定は鵜呑みにしない)。手書き重複の置き換え先になる部品は、削除せず使う側を寄せる。
- 意図的な先送りは `ponytail: <上限>, <見直す条件>` とコメントする。
- `/ponytail-review` `/ponytail-audit` `/ponytail-debt` `/ponytail-gain` `/ponytail-help` は頼まれたときだけ。報告のみで、修正は指示された番号の分だけ。止めるときは「stop ponytail」。
- 省略しない: 問題の理解、信頼境界の入力検証、データ損失を防ぐエラー処理、セキュリティ、アクセシビリティ、明示的に頼まれた機能。非自明なロジックには確認手段(型チェックか小さなテスト)を1つ残す。
