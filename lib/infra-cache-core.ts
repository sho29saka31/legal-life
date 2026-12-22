/**
 * infra(Neon)から読む、変化の少ないデータ(お知らせ)を、Workers KV(FLAGS)に置いて使い回す
 * (中身は Cloudflare に依存しない。テストしやすいように分けた)。
 * すべてのページのレイアウトがお知らせを読むため、稼働状況ページ(status)の外形監視が開くたびに infra が起き、
 * 5分は眠れなかった(無料枠の計算時間を使い切る)。
 *
 * 管理画面(adac)・お問い合わせ(service)・status は、infra に書いたら FLAGS の `infra:changed` に時刻を書く。
 * KV の値は、次のときに DB から読み直す:
 *  - KV に無い・読めない
 *  - `infra:changed` が、前に読んだときと違う(管理画面でお知らせを変えた、など)
 *  - `infra:changed` が3分以内(KV の反映の遅れ・書き込みのまとめ(60秒)で、変更を取りこぼさないため)
 *  - 3時間の区切り(UTC 0・3・6…時)をまたいだ(予約公開のお知らせは、DB の時刻で見えるようになるため。最大3時間遅れる)
 * DB が読めなかったときは、KV に古い値があればそれを返す(お知らせの表示でページを止めないため)。
 */
export const RESYNC_MS = 3 * 60 * 60 * 1000;
export const RECENT_MS = 3 * 60 * 1000;
export const CHANGED_KEY = "infra:changed";

export type CacheKv = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
};

export type Cached<T> = { seen: string | null; window: number; rows: T };

export const resyncWindow = (now: number) => Math.floor(now / RESYNC_MS);

export function canUse<T>(c: Cached<T> | null, changed: string | null, now: number): boolean {
  if (!c || !("rows" in c)) return false;
  if (c.seen !== changed) return false;
  if (c.window !== resyncWindow(now)) return false;
  if (changed !== null && now - Number(changed) < RECENT_MS) return false;
  return true;
}

function parse<T>(raw: string | null): Cached<T> | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Cached<T>;
  } catch {
    return null;
  }
}

export async function cachedInfraRead<T>(kv: CacheKv | null, key: string, read: () => Promise<T>, now: number): Promise<T> {
  if (!kv) return read();
  let changed: string | null = null;
  let cached: Cached<T> | null = null;
  try {
    const [c, raw] = await Promise.all([kv.get(CHANGED_KEY), kv.get(key)]);
    changed = c;
    cached = parse<T>(raw);
  } catch {
    // KV が読めないときは、DB から読む
  }
  if (cached && canUse(cached, changed, now)) return cached.rows;
  let rows: T;
  try {
    rows = await read();
  } catch (e) {
    if (cached) return cached.rows;
    throw e;
  }
  try {
    await kv.put(key, JSON.stringify({ seen: changed, window: resyncWindow(now), rows } satisfies Cached<T>));
  } catch {
    // 書けなくても、次に DB から読み直すだけ
  }
  return rows;
}
