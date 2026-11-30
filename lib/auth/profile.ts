const AUTH_APP_URL = "https://auth.saka2931.jp";

/** display_nameは全サービス共通データのため、auth.saka2931.jpの/api/profile経由でのみ読み書きする。 */
export async function getDisplayName(): Promise<string | null> {
  try {
    const res = await fetch(`${AUTH_APP_URL}/api/profile`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string | null };
    return typeof data.display_name === "string" ? data.display_name : null;
  } catch {
    return null;
  }
}
