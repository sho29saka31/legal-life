# Changelog（legal&life）

このセッションで把握している主要な変更履歴。日付が特定できないものは実施内容のみ記載。

## 2026-12-22(外部へのリンクを、新しいタブで開く)
- Change: 別のサイト(saka2931.jp の別のサブドメイン・e-Gov・GitHub Pages など)へのリンクに、`target="_blank" rel="noopener noreferrer"` を付けた。`rel="noopener"` だけ・`rel="noreferrer"` だけのものも、`noopener noreferrer` にそろえた。ただし、ログイン・新規登録・アカウント画面(auth)へのリンクと、アカウント設定から各サービスの設定へのリンクは、一般的な動きに合わせて、同じタブで開く。同じサイトの中のリンクと、ログインの転送(リダイレクト)も、そのまま

## 2026-12-18（記号と絵文字を、インライン SVG に置き換える）
- Change: 画面に出していた記号・絵文字(▲ ◀ ▶ → ← › × ✓ ✕ ⭕ ❌ ✅ 🎉 🏆 📖 📚 📰 📜 🎓 🛡️)を、`components/icons.tsx` のインライン SVG に置き換えた。色は `currentColor` で、文字の色に合わせる。追加したアイコン: 矢印・山かっこ(左右・上)・丸(正解)・丸のばつ(不正解)・丸のチェック・きらきら・トロフィー・学位帽・盾
- Change: 学習コースの絵文字の欄(`emoji`)を、アイコンの名前の欄(`icon`)に変えた(`components/study/CourseIcon.tsx`)
- 文章の中の「→」(お知らせの題名・FAQ の手順の説明など)は、記号ではなく文章の一部なので、そのまま

## 2026-12-18（学習をスライド+練習問題の形に、ニュースを読みやすい見た目に）
- Change: 法令学習を、Progate のような形にした。コース(記事)の各セクションを1レッスンとして、段落・箇条書き・表・条文の引用を1枚ずつのスライドで読み進め、練習問題(3択)に答える。間違えても何度でも選び直せて、正解すると解説が出る。レッスン完了の画面で、最初の答えで正解した数を出す。進み具合(完了したレッスンと点数)は、このブラウザの localStorage だけに保存し、アカウントにも DB にも保存しない
- Add: レッスンの画面 `/content/study/<コース>/<レッスン番号>`、コースの一覧に進み具合のバーと色つきカード、コースの画面にレッスン一覧(完了のチェックと「つづきから」)。練習問題は `data/studyQuiz.ts`(コースの slug → レッスン番号 → 問題)。問題は、そのレッスンの本文・引用から答えられるものだけにする
- Change: 法令ニュースを、ニュースサイトのような見た目にした。一覧は最新の記事を大きく、残りは月ごとの見出しで並べる。種類(施行・成立・公布・その他)を色つきのラベルにした。記事は、要約の囲み・読みやすい行間の本文・番号つきのポイント・出典・ほかのニュースの順
- 学習・ニュースは、これまでどおり合言葉の Cookie を持つ人だけに見せる(正式公開前)

## 2026-12-17（説明文書から認証サービスのドメイン名を外す）
- Docs: README・docs・CLAUDE.md に書いていた認証サービスのドメイン名を「共通アカウントサービス（auth）」や `<AUTH_BASE_URL>` に置き換えた。公開リポジトリの説明文が検索のAIによる概要に引用されていたため。コードと動作は変更なし

## 2026-12-11（学習・ニュースの初期記事と、合言葉による限定公開）
- Add: 法令学習の記事3本（日本国憲法のきほん、18歳で成人、クーリング・オフ）と、法令ニュース4本（共同親権などの改正民法の施行、自転車の青切符、スマホソフトウェア競争促進法の全面施行、拘禁刑の施行）を追加。記事は `data/study.ts`・`data/news.ts` に1件足すだけで一覧と記事ページ（`/content/study/<slug>`・`/content/news/<slug>`）に出る。各記事に出典（e-Gov法令検索・省庁のページ）と確認日、法的助言ではない旨の注意書きを付けた
- Change: 学習・ニュースは正式公開前のため、メンテナンス確認用と同じ合言葉（`?viewer=<合言葉>` で発行される `maint-viewer` Cookie）を持つ人だけに見せる。持っていなければ proxy が 404（`X-Robots-Tag: noindex`）を返し、各ページも `requireViewer()` で 404 にする。題名などのメタデータも Cookie がなければ出さない。正式公開するときは `proxy.ts` の判定と各ページの `requireViewer()` を消す
- 旧 `/content/study/constitution-of-japan` の「作成中」ページは、同じURLの記事に置き換えた

## 2026-12-11（依存関係の更新）
- Chore: 依存関係を更新（marked 18.3.0→18.4.1、next 16.4.6→16.5.1、postgres 4.2.0→4.3.0、@types/node 26.6.11→26.6.12、eslint-config-next 16.4.6→16.5.1、wrangler 4.171.0→4.173.1）。開発用の依存の minimatch も 11.0.12 に上げ、`npm audit` は0件。型チェック・lint・ビルドは通過

## 2026-12-05（AIチャットの回数制限をインスタンスをまたいで数える）
- Fix: `api/chat` の回数制限を、Workers の Rate Limiting バインディングでも数えるようにした（IPごとに1分10回の `CHAT_LIMITER`、全体で1分30回の `CHAT_GLOBAL_LIMITER`）。これまでの制限はインスタンスごとのメモリだけだった

## 2026-12-05（連携未許可の人が /welcome を開くと往復し続ける問題を修正）
- Fix: `requireAuth` は `/api/me` が 403（`link_required`）を返したとき、auth のログイン画面ではなく連携の画面（`/link?service=legal_life`）へ送るようにした。ログイン済みの人をログイン画面へ送ると、auth がすぐ return_to へ戻すため、/welcome とログイン画面を往復し続けていた

## 2026-12-05（チャット履歴の保存件数に上限）
- Fix: `/api/chat-history` の保存を1人あたり1,000件までにした。回答の文字列はブラウザから送られるため、上限が無いと繰り返し送るだけでDBを膨らませられた。上限を超える保存は 409（`history_limit`）を返し、チャット画面では回答を表示したまま「上限に達したため保存していません」と知らせる

## 2026-12-05（点検の指摘を片付ける: ll-7〜13）
- 法令検索の強調表示で、検索語が「amp」「lt」などのとき、`&lt;` などがそのまま見えたのを直した（一致を探してから、部分ごとにエスケープする）
- 使われない `asAnon`、存在しない `/admin` の除外を消し、wrangler.jsonc の古いコメント（Phase 7）を直した
- ハンバーガーメニューを開いている間、Tab・Shift+Tab の移動をボタンとメニュー項目の中に閉じ込めた（背後の要素へ移らない）。既知の問題から外した
- メンテナンス中の確認用 Cookie（`maint-viewer`）に、合言葉そのものではなく、合言葉を鍵にした HMAC-SHA256 を入れるようにした。照合は定数時間。古い Cookie は通らなくなるので、確認中の運営者は `?viewer=<合言葉>` で開き直す
- 画面のリンクとブラウザからの fetch が向く auth の URL を、ビルド時の `NEXT_PUBLIC_AUTH_BASE_URL`（未設定なら本番）で切り替えられるようにした（`lib/authUrl.ts`）。staging のビルドで本番の auth を触らないため
- お知らせの取得で、公開条件（有効かつ予約日時を過ぎたもの）を SQL でも明示した（RLS との二重化。service と同じ条件）
- GitHub Actions の CI（lint・型チェック・ビルド）を追加した

## 2026-12-03（独自のアクセスログを廃止）
- Remove: 独自のアクセスログ（`components/AccessLogger.tsx`・`/api/access-log`・`legal_life.access_logs`）を廃止し、アクセス解析をGA4（GTM経由、Consent Mode v2）だけにした。Cookieを拒否した人まで記録しており、GA4と内容も重なっていたため。テーブルの削除は `supabase/migrations/20261203120000_drop_access_logs.sql`（**最後**に手動で適用。service・legal-life のデプロイは 2026-12-04 済み、status のデプロイはポリシーの効力発生 2026-12-11 07:41 JST の後、テーブルの削除はその後）。FAQ・README・docs の記述を合わせた（[ADR](ADR.md) ADR-013）

## 2026-12-03（チャット履歴を90日で自動削除）
- Change: 連携を許可した人のチャット履歴（`chat_history`）を、作成から180日ではなく90日で自動削除するようにした。削除は status の Cron（`cron/tasks.ts`）が毎日行う。FAQ・README・ARCHITECTURE の日数を合わせ、プライバシーポリシー（service）も同じ日数に変更した

## 2026-11-29（チャットのレート制限のIP取得を修正）
- Fix: `api/chat` のレート制限のキーを `x-vercel-forwarded-for`／`x-real-ip` から `cf-connecting-ip` に変更。Cloudflare上では前者を送信元が自由に付けられ、リクエストごとに違う値を送るだけで制限をすり抜けられた

## 2026-11-14（依存関係の更新）
- Chore: 依存関係を更新（@supabase/supabase-js 2.118.0→2.119.0、@vercel/speed-insights 2.0.0→2.1.0、marked 18.1.2→18.2.0、next 16.4.3→16.4.6、sanitize-html 2.18.1→2.18.2、@tailwindcss/postcss 4.3.3→4.3.5、eslint 10.13.0→10.14.0、eslint-config-next 16.4.3→16.4.6、postcss 8.5.31→8.5.32、tailwindcss 4.3.3→4.3.5）。型チェック・lint・ビルドは更新前と同じ結果

## 2026-11-12（TypeScript 7・Node 26 へ更新、Dependabot の版上げを有効化）
- 型チェック（`npx tsc`）を TypeScript 7 に更新。TypeScript 7 にはまだプログラム用のAPIがないため、lint（typescript-eslint）とビルド（`next build`）は、公式の互換パッケージ（`@typescript/typescript6`）のAPIを使う。`package.json` の `@typescript/native` が TypeScript 7、`typescript` が互換パッケージ
- 実行環境を Node 26 系に変更（`package.json` の `engines`）。`@types/node` も 26 系に
- `.github/dependabot.yml` を追加（週1回、開発用と本番用にまとめて版上げの PR を作る）

## 2026-11-02（Cookie同意を全サイト共通に）
- Cookie同意（`cookie_consent`）の保存先を `.saka2931.jp` 共通にした（service・auth・status・legal-life・Sporive のどこで選んでも全サイトに効く）。共通化前のホスト単位のCookieと並ぶ場合は、最も新しいものを採用する

## 2026-11-02（お知らせ: 表示先の複数選択に対応、スラッグを廃止）
- お知らせの表示先を、新しい列 `services`（複数選択）で判定するように変更した（`legal_life` を含むものを表示）
- **URLスラッグを廃止**。お知らせ詳細のURLを `/info/details/[id]`（自動生成のID）に統一した。旧スラッグのURL（`/info/details/0013` など）は404になる（詳細ページはnoindexでサイトマップにも載せていないため、検索結果への影響は小さい）
- お知らせ一覧に「全サービスのお知らせを見る」ボタンを追加（`https://saka2931.jp/news`）

## 2026-11-02（service を saka2931.jp に移転）
- 規約類・お問い合わせへのリンクと、`/law/*`・`/info/contact` のリダイレクト先を、service.saka2931.jp から移転した `https://saka2931.jp` に変更。沿革（2026年9月）の記述は当時の記録として残した

## 2026-10-30（/law/*・/info/contactのリダイレクトを恒久（308）に変更）
- service側へ移した規約類・お問い合わせのパスは、`redirect()`（一時的な307）から`permanentRedirect()`（恒久の308）に変更した。検索エンジンへ評価を引き継ぐため

## 2026-10-27（お知らせ本文：旧サイトの囲み・表・画像の見た目を復元）
- Markdown化で失われていた旧サイトのCSS（`info-plus.css`）を `app/globals.css` の `.announcement-body` に移植した。引用 `>` は水色見出しの囲み（`update-point`）、先頭に `[!IMPORTANT]`（赤の重要）・`[!WARNING]`（黄の注意）・`[!TIP]`（水色の案内）を書くと囲みの種類が変わる。強調は下線ハイライト、表は2列＝項目と内容、3列以上＝比較表（中央寄せ・横スクロール）
- 画像は `![代替テキスト](URL "ラベル")` で表示できる。並べると「変更前 → 変更後」の比較表示になる。サニタイズは `img`（`src`・`alt`のみ）と、上記の決まったクラスだけを通す。確認: `node --experimental-strip-types lib/sanitizeHtml.check.ts`

## 2026-10-26（お知らせ本文をMarkdownに統一）
- お知らせ本文をMarkdownに統一。`lib/sanitizeHtml.ts` の `renderAnnouncementBody` が、`marked` でHTMLに変換してからサニタイズして表示する（見出しはすべてh3、`>` の引用は灰色の囲み、表・リスト・リンクに対応）。移行前に保存されたHTML本文（先頭がタグ）は、変換せずサニタイズだけして従来どおり表示する。確認: `node --experimental-strip-types lib/sanitizeHtml.check.ts`
- URLスラッグのないお知らせ（全体向けなど）も一覧・通知バーに表示する。詳細ページのURLはスラッグの代わりにidを使う
- 詳細ページに番号付きリスト（`ol`）の見た目を追加

## 2026-10-24（依存・実行環境の更新）
- 依存を最新版へ更新（next 16.4.3 / react 19.3.1 / TypeScript 6.0 など）。実行環境をNode 24系に変更（`package.json` の `engines`）
- Tailwind CSSを3系から4系へ移行（`tailwind.config.ts` を廃止し `app/globals.css` の `@theme` へ、PostCSSプラグインを `@tailwindcss/postcss` に変更、`autoprefixer` を削除）
- Next 16の推奨に合わせ、`middleware.ts` を `proxy.ts` に改名（関数名も `proxy`）
- ESLint 10を導入（`eslint.config.mjs`）。`lint` スクリプトを廃止された `next lint` から `eslint` に変更

## 2026-10-06（ポニーテール再監査）
- 参照のないコードを削除：`lib/deviceInfo.ts`、`lib/supabase/serverClient.ts`、表示名の更新をauthへ移した後に残っていた `updateDisplayName()`、使われていない依存 `resend`（メール送信はserviceへ移行済み）
- 何もしない薄いラッパー `components/SiteChrome.tsx` を削除し、`app/layout.tsx` から直接ヘッダー・フッター・Cookieバナーを描画
- デッドフラグ `account_features` を削除（アカウント操作はauthに移管済みで参照のみだった）：`lib/feature-flags.ts` のキーと関連docsと、`saka2931-infra` の `feature_flags` の行（`service='legal_life'`）を削除
## 2026-10-05（.env.local.exampleをGitHubから削除）
- サンプルの環境変数ファイル `.env.local.example` を、GitHub上の全履歴から削除した（`git filter-repo` による履歴の書き換え。過去のコミットのSHAはすべて変わっている）。`.gitignore` で再追加を防ぎ、README・docsのセットアップ手順を `docs/ENVIRONMENT.md` の参照に変更した。履歴中に秘密の値（APIキー等）は含まれていなかった

## 2026-10-05
- ドキュメント監査：READMEのメンテナンス記述を503の挙動に合わせた
- 表示名をauthに統一（#48）。本番DBの `legal_life.profiles.display_name` 列を削除（ADR-010の未完了事項のうち表示名の列は完了。旧アカウント機能のテーブル削除は未実施）
- 緊急メンテナンスの `/maintenance` を、リダイレクト（最終的に200）からURLを変えないrewriteによる **HTTP 503＋`Retry-After: 600`** に変更。外形監視が正常と誤判定していた問題の解消

## 2026-10-04
- ドキュメント更新：Supabase AuthのCustom SMTP（Resend）は設定済み（Sender nameは `auth` に統一）、漏洩パスワード保護は有料プラン向けのため利用不可、メール送信のレート制限は未調整の可能性があり要確認、と反映
- ドキュメント一式をWikiから `docs/` へ取り込み、現行仕様に合わせて更新（ADR-012）。旧 `docs/user_guide.md` は `User-Guide*.md` に置き換え
- 全ページのmetadata説明文を書き換え、OGP・Twitterカード・canonicalを整備（`lib/seo.ts`）
- エラーページを標準の配置（`not-found.tsx` / `error.tsx` / `global-error.tsx` / `maintenance/page.tsx`）へ整理し、緊急メンテナンス時は `/maintenance` へのリダイレクトに統一（以前は `/error/503` へのrewrite。ADR-011）
- 緊急メンテナンスが `saka2931-service` のRLS（`maintenance_lockdown`）でも効くようになった（infra→service同期）。`legal_life` の全テーブルが対象で、管理者とservice_roleは対象外

## 2026-09-20
- `CLAUDE.md` にponytail（怠け者のシニア開発者）規約を導入し、Phase D移行で残った未使用コードを削除

## 2026-09-16（認証機能のauthアプリへの一元化、Phase D）
- ログイン・サインアップ・パスワード再設定・MFA・パスキー・端末管理・アクティビティ履歴・アカウント削除を共通アカウントサービス（auth）へ完全移管。legal-lifeの `/account/*` 一式を削除し、`requireAuth()` は auth への転送のみに（ADR-010）。表示名は auth の `/api/profile` 経由（`lib/auth/profile.ts`）
- `AuthSessionWatcher` を新設（`auth_app.sessions` にこの端末を登録・監視。旧 `SessionWatcher` の後継）
- 会員向け通知メール（`/api/mail`・`lib/mail/resend.ts`）機能を削除。アプリからのメール送信は無くなった
- `service_role` に `legal_life` スキーマの権限が無かった点を修正（`20260916094500`）
- サニタイズ処理を `isomorphic-dompurify`（jsdom）から `sanitize-html` へ置き換え。jsdom依存がturbopackバンドルでESMエラーとなり全ページ500になる障害の再発を根本的に解消（#37・#38）
- **[Medium]** `access_logs` のレート制限がXFF偽装で無効化できた点を修正（`x-vercel-forwarded-for` 基準へ。`20260916051500`）。お知らせ本文のXSS対策・セキュリティヘッダーを追加（#36）

## 2026-09-15（追記）
- `robots.txt` を追加し、正式公開前ページのクロールを抑制（#34）

## 2026-09-15
- アカウント削除(予約制)機能をauthアプリへ移設。`/account/delete`は外部リンクへのリダイレクトに変更。**下記「既知の問題」にあった実削除未実装の問題は、auth側に猶予期間経過後の削除を実行するpg_cron+APIルートを新設したことで解消済み**
- 全リポジトリ横断セキュリティ監査（security-reviewスキル）で発見・修正:
  - **[Medium]** `api/chat/route.ts`のレート制限がX-Forwarded-Forの先頭要素（クライアントが自由に付与できる値）をキーにしており、リクエストごとにランダムなIPを送るだけで無効化できた。改ざん不可な`x-vercel-forwarded-for`に切り替え
  - **[Medium]** お知らせ本文（`service_announcements.body`）を無サニタイズで`dangerouslySetInnerHTML`していた。書き込みは管理コンソール経由のみだが、多層防御として`isomorphic-dompurify`でサニタイズ
  - **[Low]** `access_logs`に頻度制限が一切なく、未認証で誰でも到達できるためDB肥大化・DoSのリスクがあった。IPアドレス単位のレート制限トリガーを追加
  - `api/chat/route.ts`の例外メッセージをそのまま返していた箇所を汎用メッセージに変更（内部実装の詳細漏洩防止）
  - `next.config.ts`にセキュリティヘッダーを追加
  - Next.js 15→16.3.5に更新（前回「既知の受容リスク」としていたpostcssのmoderate/high脆弱性もこれで解消）

## 2026-09-14
- ハンバーガーメニューの「アカウント」が常にログイン画面になる不具合を修正
- `legal_life`スキーマの`anon`/`authenticated`ロールへのテーブルGRANT漏れを修正（Sporiveと同時に発覚。プロフィール登録・各種書き込みが失敗する障害の原因）
- ドキュメント整理：`docs/session-handoff.md`（旧Firebase移行ログ）・`docs/vercel-new-project-guide.md`（完了済みセットアップ手順）を削除、`docs/user_guide.md`を最新化、README全面刷新、`.env.local.example`を新規作成
- ユーザーガイドをGitHub Wikiへ移行
- 包括ドキュメント監査で発見：`SessionWatcher.tsx`のRealtime購読スキーマ不一致により強制ログアウトの即時反映が機能していなかったバグを修正（[ADR](ADR.md) ADR-007参照）
- 包括ドキュメント監査（ラウンド2）で発見：`/account`・`/account/activity`のUI表示が「アクティビティ履歴は最大1年/過去1年間」となっていたが、実際は`activity_log`に自動削除ジョブがなく無期限保持だった（表示とデータ保持の不一致）。UI文言を「最新50件」に修正
- 包括ドキュメント監査（ラウンド3）で発見：`components/MaintenancePopup.tsx`（準備中ページのポップアップ）にフォーカストラップが未実装だった問題を修正（`OtpPanel.tsx`と同じパターンを適用）。`npm audit fix`で`next`由来のcritical/high脆弱性・`nanoid`/`sharp`のhigh脆弱性を解消（`postcss`のmoderate/highはNext.js 16メジャーアップグレードが必要なため既知の受容リスクとして残存）
- 包括ドキュメント監査（ラウンド4）で発見：アカウント削除ページが「30日後に完全削除されます」と表示するが、`scheduled_deletion`到来後に実際の削除を実行するcronジョブ・APIが実装されていないことが判明（[ADR](ADR.md) ADR-008参照）
- `lib/browserInfo.ts`の`fetchLocation()`が外部サービス（ipapi.co、失敗時はCloudflareのtraceエンドポイント）へブラウザから直接IPアドレスを送信していた。プライバシーポリシーへの開示漏れが監査で発覚し、この外部送信を停止（呼び出し元`AccessLogger.tsx`・`lib/auth/session.ts`の変更は避け、`fetchLocation()`は常に「不明」を返すのみに変更。ログイン地域・アクセス地域のUI表示自体は維持）
- コード監査（ラウンド5・セキュリティ観点）で発見：`decR()`単体では防げないオープンリダイレクトの構造的リスク、`access_logs`/`contact_inquiries`への無制限・無検証な公開INSERTを修正（PR #32）
- コード監査（ラウンド6・ロジック/正確性観点）で発見：共有端末で別ユーザーがログインするとセッション登録が失敗し後発ユーザーのセッションがDBに一切登録されない問題、複数登録したTOTPファクターのうち先頭以外が実際には機能しない問題、ログイン方法ページの「最後の手段」判定がパスキーを数えていなかった問題を修正（PR #33）

## 全面リライト（Cloudflare Pages → Next.js/Vercel）
- 静的HTML/CSS/vanilla-JSサイト（Cloudflare Pages）から、Next.js(App Router) + TypeScript + Tailwind CSSへ全面リライトし、Vercelへ移行

## 認証基盤の刷新
- localStorage認証からCookieベース（`@supabase/ssr`）へ移行
- Cookieドメインを`.saka2931.jp`に設定し、Sporiveとのログインセッション共有（SSO）に対応
- Google OAuth・パスキー(WebAuthn)・TOTPによる2段階認証を追加

## セキュリティレビュー（Round 1・2）
- `profiles.role`の権限昇格を防止：RLSポリシーがカラム単位の制限をしていなかったため、一般ユーザーがPostgREST経由で自分自身に管理者権限を付与できる脆弱性を発見・修正（BEFORE UPDATEトリガー`prevent_role_self_escalation`を追加）
- `sessions.should_logout`の巻き戻しを防止：セッショントークンを盗んだ攻撃者が強制ログアウトを打ち消せる脆弱性を発見・修正（BEFORE UPDATEトリガー`restrict_session_self_update`を追加。`browser`/`os`/`device`/`location`/`login_at`等の偽装も同時に防止）
- 強制ログアウトの監査証跡を追加：`should_logout`のfalse→true変化を`activity_log`に自動記録するAFTER UPDATEトリガー（`log_session_forced_logout`）を追加し、`/account/activity`から確認可能に
- 詳細は [ADR](ADR.md) ADR-006を参照

## データ保持ポリシー
- `access_logs`：90日を超えたものをpg_cronで日次自動削除
- `chat_history`（AIチャット履歴、ログイン中のみSupabaseに保存）：180日を超えたものをpg_cronで日次自動削除

## データベース基盤の統合
- 独自のSupabaseプロジェクトから、Sporiveと共有する`saka2931-service`プロジェクト（`legal_life`スキーマ）へ移行
- 注意：`supabase/migrations/`の既存ファイルは`public`スキーマを前提に書かれたままで、`public`→`legal_life`への実際のテーブル移動はマイグレーション履歴として残っていない（手動操作）。新規環境を構築する場合は、マイグレーション適用後に別途`legal_life`スキーマへの移動が必要
- 初期実装（Cloudflare Pagesからのリライト時）で作成した`announcements`・`contents`・`history`の3テーブルは、saka2931-infra参照への切替後は完全に未使用（デッドテーブル）。クリーンアップ用のDROPマイグレーションは未実施

## メール送信基盤の移行
- Gmail SMTPからResendへ移行（送信元ドメイン`mail.saka2931.jp`）
- Supabase Auth自体のメール（サインアップ確認・パスワードリセット等）についてもCustom SMTP設定でResend経由に切り替える予定（設定自体はユーザー作業待ちで本セッション終了時点では未完了。[User Guide Pending Actions](User-Guide-Pending-Actions.md) §1-2参照）

## saka2931.jpインフラ統合
- お知らせ機能を`saka2931-infra`の`service_announcements`参照に変更し、`/info`・`/info/details/[slug]`を動的化。ヘッダーバナーを`show_in_bar`列で制御
- 既存お知らせ(~20件)を`service_announcements`へ移行
- 機能フラグ（緊急メンテナンス・アカウント機能・メール送信・AIチャット）を`saka2931-infra`の`feature_flags`参照で実装
- お問い合わせを`service.saka2931.jp/contact/legal-life`へ集約、旧お問い合わせページ・管理画面を廃止しリダイレクト
- プライバシーポリシー・利用規約の文言を`service.saka2931.jp`と重複排除

## その他
- `error.tsx`/`global-error.tsx`を新規作成
- アカウント削除予定日の表示をJSTに統一

## 既知の問題
- Webアクセシビリティ：ハンバーガーメニュー表示時に、背後の要素にTabキーが反応してしまう問題を調査中（アカウントログイン画面のOTP/パスキー再認証モーダルは解消済み、詳細は[Runbook](RUNBOOK.md)参照）
- ~~アカウント削除の実削除処理が未実装（[ADR](ADR.md) ADR-008参照）~~ → 2026-09-15解消。アカウント削除機能をauthアプリへ移設し、猶予期間経過後の実削除を実行するpg_cron+APIルートを新設済み（上記「2026-09-15」参照）
