import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { asInfraAnon } from "@/lib/server/db";
import { cachedInfraRead, type CacheKv } from "@/lib/infra-cache-core";
import { renderAnnouncementBody } from "@/lib/sanitizeHtml";

export type Announcement = {
  /** お知らせのID(自動生成のUUID)。詳細ページのURL(/info/details/[id])に使う */
  id: string;
  title: string;
  /** 公開・更新日の表示用テキスト（例: "公開日: 2026/1/1"）。管理画面で未入力の場合は日付から自動生成する */
  dateLabel: string;
  /** 一覧・トップページでの新着順ソート用 */
  publishedAt: string;
  /** 表示用HTML（管理画面で入力されたMarkdownを変換・サニタイズしたもの） */
  bodyHtml: string;
  level: "info" | "notice" | "warning";
  /** ヘッダー直下のバナー（重要なお知らせ）に表示するか。管理画面で個別に設定する */
  showInBar: boolean;
};

/** 一覧の「公開・更新日」列に表示するシンプルな日付表記（例: "2026/1/1"） */
export function formatSimpleDate(iso: string): string {
  // 日本時間(JST)で表示する(Workers はUTCで動くため、日付をまたぐ時刻(JST 0:00〜9:00)で、前日の日付になってしまう)
  const [y, m, d] = new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" }).split("/");
  return `${y}/${m}/${d}`;
}

function formatDateLabel(publishedAt: string): string {
  return `公開日: ${formatSimpleDate(publishedAt)}`;
}

// 取得結果は同じ実行環境(isolate)で60秒だけ使い回す(以前の「60秒ごとに再検証」と同じ鮮度)。
// さらに同じリクエストの中(レイアウトとページ)では、React の cache で1回にまとめる。
const MEMO_MS = 60_000;
let memo: { value: Announcement[]; at: number } | null = null;

/**
 * saka2931-infra（管理画面が書き込む）から、表示先に legal_life を含む有効な
 * お知らせを新しい順に取得する。RLSにより公開済み
 * （is_active=true かつ scheduled_atが未来でない）行のみが返る。
 */
export const getAnnouncements = cache(async (): Promise<Announcement[]> => {
  if (memo && Date.now() - memo.at < MEMO_MS) return memo.value;
  const value = await fetchAnnouncements();
  memo = { value, at: Date.now() };
  return value;
});

type AnnouncementRow = { id: string; title: string; body: string; level: string; date_label: string | null; published_at: string; show_in_bar: boolean };

function flagsKv(): CacheKv | null {
  try {
    return ((getCloudflareContext().env as { FLAGS?: CacheKv }).FLAGS) ?? null;
  } catch {
    return null; // next dev など Cloudflare のコンテキストが無い場合(毎回 DB から読む)
  }
}

// infra が眠れるように、DB の結果は KV に置き、変化が無いあいだは使い回す(lib/infra-cache-core.ts)
const ANNOUNCEMENTS_KEY = "legal_life:announcements";

async function fetchAnnouncements(): Promise<Announcement[]> {
  const data = await cachedInfraRead<AnnouncementRow[]>(flagsKv(), ANNOUNCEMENTS_KEY, readAnnouncementRows, Date.now());
  return data.map((a) => ({
    id: a.id,
    title: a.title,
    dateLabel: a.date_label || formatDateLabel(a.published_at),
    publishedAt: a.published_at,
    bodyHtml: renderAnnouncementBody(a.body),
    level: a.level as Announcement["level"],
    showInBar: a.show_in_bar,
  }));
}

async function readAnnouncementRows(): Promise<AnnouncementRow[]> {
  // published_atが同一（同日移行データ等）の場合の並び順を安定させるため、created_at を副ソートキーにする。
  // 時刻は、文字列(ISO)で受け取る(画面側の整形が文字列を前提にしているため)。
  // 公開条件(有効かつ予約日時を過ぎたもの)は、DB 側の RLS に頼らずここでも明示する(service と同じ条件)。
  const data = await asInfraAnon(
    (sql) => sql<AnnouncementRow[]>`
      select id, title, body, level, date_label, to_jsonb(published_at) #>> '{}' as published_at, show_in_bar
      from public.service_announcements
      where 'legal_life' = any(services) and is_active = true and (scheduled_at is null or scheduled_at <= now())
      order by published_at desc, created_at desc`,
  );
  // postgres の結果(配列に件数などが付いたもの)を、KV に置ける素の配列にする
  return data.map((a) => ({ ...a }));
}

/**
 * ヘッダー直下に常時表示する重要なお知らせを新しい順に取得する。
 * 管理画面で「通知バーに表示する」を有効にしたお知らせのみが対象
 * （レベルとは独立して個別に設定できる）。
 * root layoutから全ページで呼ばれるため、取得に失敗してもサイト全体の表示を
 * 止めないよう、ここでは例外を投げずバナー非表示（空配列）として扱う。
 */
export async function getImportantAnnouncements(
  limit: number
): Promise<Announcement[]> {
  try {
    const announcements = await getAnnouncements();
    return announcements.filter((a) => a.showInBar).slice(0, limit);
  } catch {
    return [];
  }
}
