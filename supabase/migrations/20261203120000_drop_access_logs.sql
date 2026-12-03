-- 独自のアクセスログ(legal_life.access_logs)を廃止する(2026-12-03、ADR-013)。
-- アクセス解析は GA4(GTM 経由、Consent Mode v2)だけにする。
--
-- 適用順序(重要。2026-12-04 に修正):
--   1. legal-life の新しい版(AccessLogger・/api/access-log を外したもの)と、service の新しい版
--      (プライバシーポリシー: チャット履歴 90 日)をデプロイする。→ 2026-12-04 07:41 JST に済み。
--      ポリシーは掲載の 7 日後(2026-12-11 07:41 JST)に効力を生じる。
--   2. saka2931-status の新しい版(cron/tasks.ts の cleanup() が、チャット履歴を 90 日で削除し、
--      access_logs の削除を外したもの)は、ポリシーの効力発生(2026-12-11 07:41 JST)の後にデプロイする。
--      先にデプロイすると、猶予の前に、作成から 91〜180 日のチャット履歴が消えてしまう。
--   3. このファイルを saka2931-service(Neon)の neondb に適用する。必ず最後(status のデプロイ後)。
--      先にテーブルを消すと、まだ古い status の日次削除が失敗し、その後に続く chat_history などの
--      削除まで止まる。
-- テーブルを消すと、たまっていた記録も消える(元に戻せない)。

set local lock_timeout = '4s';

-- トリガー(access_logs_rate_limit)・RLS ポリシー・インデックスは、テーブルと一緒に消える
drop table if exists legal_life.access_logs;
drop table if exists legal_life.access_logs_rate_limit;
drop function if exists legal_life.rate_limit_access_logs();
