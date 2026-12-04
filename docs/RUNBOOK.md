# Runbook（legal&life）

## 会員登録・データ書き込みが「permission denied for table X」で失敗する

**原因**：`legal_life`スキーマの`anon`/`authenticated`ロールへのGRANTが欠落している（2026-09-14に実際に発生。Sporiveの`sporive`スキーマと同時に発覚）。

**確認方法**：
```sql
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'legal_life' and grantee in ('anon', 'authenticated');
```

**対処**：
```sql
grant usage on schema legal_life to anon, authenticated;
grant select, insert, update, delete on all tables in schema legal_life to anon, authenticated;
grant usage, select on all sequences in schema legal_life to anon, authenticated;
alter default privileges in schema legal_life grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema legal_life grant usage, select on sequences to anon, authenticated;
```

## 他端末からの強制ログアウトが即座に反映されない

強制ログアウトは auth の「ログイン中のデバイス」（`/account/devices`）が `auth_app.sessions.should_logout` を立てる方式で、legal-lifeは `components/AuthSessionWatcher.tsx` が **60秒ごと**に `GET /api/auth-session?sid=...` で確認し、立っていれば auth のログイン画面へ送る（Realtime購読は使っていない。最大60秒の遅れは仕様）。

1. この端末の登録は localStorage の `legallife-auth-session-id`。消えている場合は次回ページを開いたときに `POST /api/auth-session` で再登録される
2. `POST /api/auth-session` が401になる場合は未ログイン、または legal-life との連携を許可していない（`lib/server/session.ts` の `getSessionUser()`）
3. `auth_app.sessions` に該当の行（`app='legal_life'`）があり、`should_logout` が立っているかを確認

## SSO（auth・Sporiveとのセッション共有）が効いていない

1. Cookie を発行するのは auth（ドメイン `.saka2931.jp`）。legal-life は Cookie を読み書きせず、サーバー側（`lib/server/session.ts`）がそのまま auth の `/api/service-session?service=legal_life` に転送して確認する
2. 転送先は `AUTH_BASE_URL`（未設定時は `https://auth.saka2931.jp`。staging は auth の staging）。auth が応答しない・5秒で応答が無い場合は未ログイン扱いになる
3. ログイン済みでも、legal-life との連携を本人が許可していなければ `/api/me` は403（`link_required`）になり、利用者として扱わない

## お知らせが表示されない・更新されない

- `/info`・`/info/details/[id]`は`saka2931-infra`の`service_announcements`（`services` に `legal_life` を含む行）を `anon` ロールで参照する。表示されない場合は、まず該当お知らせが「公開」状態になっているか確認する
- Hyperdrive のバインディング `INFRA`（`wrangler.jsonc`）が正しい接続先を指しているか確認。ヘッダーのバナーは取得に失敗すると何も出さない（`getImportantAnnouncements()`）
- レイアウトは60秒ごとに再検証する（`app/layout.tsx` の `revalidate = 60`）ため、反映まで最大60秒ほどかかる

## 認証メール（パスワードリセット等）が届かない

- Supabase **Authentication → Emails → SMTP Settings** のCustom SMTP（Resend）設定を確認（[User Guide Pending Actions](User-Guide-Pending-Actions.md) §1-2参照）。認証メール（パスワード再設定等）の送信元・テンプレートは auth の設定
- `mail.saka2931.jp`のSPF/DKIM/DMARCがResend側で検証済みか確認
- Custom SMTP（Resend）は設定済み。送信が429で失敗する場合は、Supabaseの Authentication → Rate Limits の「メール送信」上限（未調整の可能性）と、Resend側の送信上限を確認する
- 送信者名（Sender name）は `auth` に統一している。違う名前で届く場合はSMTP Settingsを確認する

## 機能フラグで一時停止したい

- 対象は `saka2931-infra` の `feature_flags`（`service='legal_life'`）。コードが参照するキーは `emergency_maintenance`・`ai_chat`（`lib/feature-flags.ts`）。該当フラグをOFFにする
- `ai_chat` をOFFにすると `/api/chat` が503（案内メッセージ）を返す
- フラグ取得に失敗した場合は「有効」がデフォルト（`saka2931-infra` 側の障害で誤って機能が止まらないフェイルオープン設計）

## 緊急にサイト全体を止めたい（緊急メンテナンス）

- legal-life の `emergency_maintenance` をONにする。コード変更・デプロイ不要
- 効果：①`proxy.ts` が全ページ（静的アセット・`/api`・`/admin`・`/maintenance`・`robots.txt`・`sitemap.xml` を除く）について `/maintenance` の画面をURLを変えずに **HTTP 503（`Retry-After: 600`）** で返す（rewrite） ②`saka2931-service` のRLS（`maintenance_lockdown`）が `legal_life` の全テーブルで anon/authenticated を拒否（管理者とservice_roleは対象外）
- 同期：infra の `feature_flags` → トリガー+pg_net → `auth_app.maintenance_state`（`service='legal_life'`）。失敗しても5分ごとの再同期cronで収束する。解除後に画面は戻ったのにデータが拒否される場合は、`select * from auth_app.maintenance_state;` で `active` を確認（最大5分）
- 取得失敗時は「止めない」側（フェイルオープン）。新しいテーブルを追加したときは `maintenance_lockdown` ポリシーを付ける（付け忘れるとそのテーブルだけロック対象外）

## ログインできない・ログイン画面に飛ばされ続ける

ログイン・登録・MFA・パスキー・パスワード再設定は **auth.saka2931.jp** の機能。legal-life側で確認すること：

1. `/welcome` など要ログインページを未ログインで開くと `https://auth.saka2931.jp/login?return_to=...` へ転送されるか（`lib/auth/requireAuth.ts`）
2. ログイン後に戻ってきても再度転送される → `/api/me` が401/403を返している。auth の `/api/service-session` に届いているか（`AUTH_BASE_URL`）、legal-life との連携を許可しているか、ブラウザがCookieを拒否していないか
3. 表示名が空 → auth の `GET /api/profile` が応答しているか（`lib/auth/profile.ts` は失敗時 `null`）。CORSエラーなら authの許可リスト（`https://legal-life.saka2931.jp`）を確認
4. ヘッダーの「アカウント」は auth の `/account` へのリンク（legal-life内にアカウント画面は無い）

## 書き込み系が「permission denied for schema legal_life」になる（service_role）

`service_role` に `legal_life` スキーマの権限が無い場合に起きる（2026-09-16に修正済み。`20260916094500_grant_service_role_schema_privileges.sql`）。`select has_schema_privilege('service_role','legal_life','usage');` で確認し、`grant usage on schema legal_life to service_role; grant select, insert, update, delete on all tables in schema legal_life to service_role;` で復旧する。

## 「Deployment was blocked」でVercelのデプロイが止まる

ヘッドコミットの作者がVercelチームのメンバーでない。`git log origin/<branch> -1 --format='%an <%ae>'` を確認する。**gitの作者設定は変更しない**。誤った作者のコミットを含むPRは、正しい作者で作り直す（履歴の書き換えはしない）。

## お知らせ本文が崩れる・表示されない

お知らせ本文は `lib/sanitizeHtml.ts`（`sanitize-html`）でサニタイズしてから表示する。許可していないタグ・属性は除去される。意図したHTMLが消える場合は許可リストを確認する。過去に `isomorphic-dompurify`（jsdom依存）がturbopackバンドルでESMエラーとなり全ページ500になる障害があり、`sanitize-html` へ置き換えた（[CHANGELOG](CHANGELOG.md) 2026-09-16）。依存を変更するときはビルドと本番プレビューで全ページが500にならないことを確認する。

## 法令検索・AIチャットの429/503

- `/api/chat` の429：IP単位10回/分、またはサービス全体30回/分の制限（Rate Limiting バインディング `CHAT_LIMITER`・`CHAT_GLOBAL_LIMITER`）。503：`ai_chat` フラグがOFF。403（`ai_consent_required`）：AIへの送信の同意Cookieが無い。上記「法令検索が表示されない・AIチャットが応答しない」も参照

## ハンバーガーメニュー表示時にTabキーが背後の要素に反応する

既知のWebアクセシビリティ課題（`components/Header.tsx`）。フォーカストラップが未実装であることが原因。`components/MaintenancePopup.tsx` で実装済みの手動Tabトラップ（`role="dialog"` + `aria-modal` + コンテナ内`querySelectorAll`によるフォーカス循環）と同じパターンを適用して修正する。準備中ページのポップアップ（`MaintenancePopup.tsx`）はフォーカストラップ実装済み。アカウント画面（旧OTP/パスキー再認証モーダル）はauthアプリへ移ったため対象外。

## アカウント削除を申請したユーザーのデータが30日経過後も残っている

アカウント削除は **auth** が担当する（申請も実削除も）。`auth_app.user_profiles` の `deletion_pending` / `scheduled_deletion` を見て、毎日19:00 UTCの `pg_cron` ジョブ（`auth-finalize-deletions`）が `auth.admin.deleteUser()` で `auth.users` を削除し、`ON DELETE CASCADE` で関連行（legal-lifeの `profiles` を含む）が連動して消える。

> 履歴：2026-09-14の監査で「削除予約はできるが実削除の仕組みが無い」ギャップが見つかり、2026-09-15にauthへ機能を移設して解消した（[ADR](ADR.md) ADR-008）。

## エラー監視（Sentry等）は未導入

`app/error.tsx`・`app/global-error.tsx`（500系の専用画面。稼働状況ページへのリンク付き）等の本番エラーは`console.error`のみで記録され、Sentry等の外部エラートラッキングサービスとは連携していない。本番エラーの調査は、Cloudflare ダッシュボードの Worker の **Observability**（ログ・トレースを保存する設定。`wrangler.jsonc` の `observability`）でサーバー側のログを確認する。クライアント側のみで発生したエラーはWorkerのログに残らないため、再現手順の聞き取りやブラウザの開発者ツールでの確認も併用する。

## npm auditで重大な脆弱性が報告された

1. `npm audit --production`で報告内容を確認する
2. `npm audit fix`（breaking changeを伴わない範囲）でまず修正を試みる。Next.jsのメジャーバージョンアップ（`npm audit fix --force`）が必要な指摘は、既存コードとの互換性を確認した上で別途対応する
3. 2026-09-14の包括ドキュメント監査で、`next`由来のcritical/high脆弱性（Windows RCE等、GHSA-p293-qw3h-jr36ほか）と`nanoid`・`sharp`のhigh脆弱性を`npm audit fix`で解消済み。残っていた`postcss`（next 15内部の同梱依存、moderate/high）も2026-09-15にNext.js 16.3.5へのメジャーアップグレードを実施し解消済み

## 法令検索が表示されない・AIチャットが応答しない

1. 法令検索：e-Gov法令API（デジタル庁が提供する公開API）自体の障害・レート制限の可能性がある。`lib/lawSearch.ts`はAPIキー不要で直接エンドポイントを叩く実装のため、e-Gov側の障害情報は自前では確認できない（デジタル庁のお知らせ等を確認する）
2. AIチャット：`GEMINI_API_KEY`がWorkerのシークレットに正しく設定されているか確認する。先頭のモデル（`gemini-3.5-flash-lite`）が応答しないときは `gemini-3.1-flash-lite` に切り替わる（各20秒）。両方失敗すると500
3. AIチャットには、IPごとに1分間に10回、全体で1分間に30回のレート制限（`app/api/chat/route.ts`・`wrangler.jsonc`）があるため、短時間の連続失敗はこの制限に達している可能性がある
4. 機能フラグ`ai_chat`がOFFになっていないか確認する
