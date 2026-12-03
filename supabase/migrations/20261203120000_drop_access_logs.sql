-- 独自のアクセスログ(legal_life.access_logs)を廃止する(2026-12-03、ADR-013)。
-- アクセス解析は GA4(GTM 経由、Consent Mode v2)だけにする。
--
-- 適用順序(重要):
--   1. legal-life の新しい版(AccessLogger・/api/access-log を外したもの)をデプロイする。
--   2. saka2931-status の新しい版(cron/tasks.ts の cleanup() から access_logs・access_logs_rate_limit の
--      削除を外したもの)をデプロイする。先にテーブルを消すと、status の日次削除がここで失敗し、
--      その後に続く chat_history などの削除まで止まるため。
--   3. このファイルを saka2931-service(Neon)の neondb に適用する。
-- テーブルを消すと、たまっていた記録も消える(元に戻せない)。

set local lock_timeout = '4s';

-- トリガー(access_logs_rate_limit)・RLS ポリシー・インデックスは、テーブルと一緒に消える
drop table if exists legal_life.access_logs;
drop table if exists legal_life.access_logs_rate_limit;
drop function if exists legal_life.rate_limit_access_logs();
