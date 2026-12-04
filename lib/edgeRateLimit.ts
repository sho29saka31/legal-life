import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimitBinding = { limit(options: { key: string }): Promise<{ success: boolean }> };

/**
 * Workers の Rate Limiting バインディングで、同じキー(IP など)からの回数を数える。
 * メモリ内の制限(rateLimit.ts)と違い、別のインスタンスに振り分けられても数えられる。
 * バインディングが無い環境(next dev など)では、制限しない。
 */
export async function isEdgeRateLimited(binding: string, key: string): Promise<boolean> {
  try {
    const limiter = (getCloudflareContext().env as Record<string, unknown>)[binding] as RateLimitBinding | undefined;
    if (!limiter) return false;
    const { success } = await limiter.limit({ key });
    return !success;
  } catch {
    return false;
  }
}
