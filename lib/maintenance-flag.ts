import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * 緊急メンテナンスのフラグを、速く・少ない回数で読むための共通処理。
 *  1. 同じ実行環境(isolate)の中では、1分間は前回の結果を使い回す
 *  2. 次に Workers KV(FLAGS。管理画面が切り替えのたびに書き写す)を読む。KV 側でも1分キャッシュする
 *  3. KV にキーが無い・読めないときだけ、これまでどおり DB を読む
 * 切り替えの反映は最大でおよそ2分遅れる(KV の反映待ち＋この1分)。
 * 取得に失敗したときは「無効」として扱う(誤って全ページを止めないため。フェイルオープン)。
 */
const TTL_MS = 60_000;
const KV_CACHE_SECONDS = 60;
const memo = new Map<string, { value: boolean; at: number }>();

type FlagsKv = { get(key: string, options?: { cacheTtl?: number }): Promise<string | null> };

async function readKv(service: string): Promise<boolean | null> {
  try {
    const kv = (getCloudflareContext().env as { FLAGS?: FlagsKv }).FLAGS;
    if (!kv) return null;
    const v = await kv.get(`maintenance:${service}`, { cacheTtl: KV_CACHE_SECONDS });
    return v === null ? null : v === "1";
  } catch {
    return null; // next dev など Cloudflare のコンテキストが無い場合
  }
}

export async function cachedMaintenanceFlag(service: string, readDb: () => Promise<boolean>): Promise<boolean> {
  const hit = memo.get(service);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  // (同時に来たリクエストで読み取りを共有はしない。Workers では別リクエストの待ち合わせが止まる原因になるため)
  let value = await readKv(service);
  if (value === null) {
    try {
      value = await readDb();
    } catch {
      value = false;
    }
  }
  memo.set(service, { value, at: Date.now() });
  return value;
}
