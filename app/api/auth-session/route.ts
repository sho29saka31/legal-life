import { NextResponse } from "next/server";
import { getSessionUser, isSameOrigin } from "@/lib/server/session";
import { asUser } from "@/lib/server/db";

const SID = /^[0-9a-f-]{36}$/i;
// 1人が登録できる端末の数(90日以内に使われたもの)。端末の一覧があふれないようにする
const MAX_DEVICES = 30;
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);

// この端末を auth_app.sessions に登録する(auth の「ログイン中の端末」に出すため)
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden_origin" }, { status: 403 });
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await request.json().catch(() => null);
  if (typeof b?.id !== "string" || !SID.test(b.id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  let result: "ok" | "id_taken" | "too_many";
  try {
    result = await asUser(user.id, async (sql) => {
      // 同じ利用者からの同時の登録で、上限を超えないよう、数えて書き込むまでを1つずつにする
      await sql`select pg_advisory_xact_lock(hashtextextended(${`legal_life.device:${user.id}`}, 0))`;
      const mine = await sql`update auth_app.sessions set browser = ${clip(b.browser, 100)}, os = ${clip(b.os, 100)}, device = ${clip(b.device, 100)}, last_active = now()
        where id = ${b.id} and user_id = ${user.id} returning id`;
      if (mine.length > 0) return "ok";
      // 新しい端末: 最近使われた端末が上限に達していたら、登録しない(古い端末は数えない)
      const inserted = await sql`insert into auth_app.sessions (id, user_id, app, browser, os, device, last_active)
        select ${b.id}, ${user.id}, 'legal_life', ${clip(b.browser, 100)}, ${clip(b.os, 100)}, ${clip(b.device, 100)}, now()
        where (select count(*) from auth_app.sessions where user_id = ${user.id} and app = 'legal_life' and last_active > now() - interval '90 days') < ${MAX_DEVICES}
        on conflict (id) do nothing
        returning id`;
      if (inserted.length > 0) return "ok";
      // 書き込めなかった: 同じ id がほかの利用者のものか、上限に達しているか
      const taken = await sql`select 1 from auth_app.sessions where id = ${b.id}`;
      return taken.length > 0 ? "id_taken" : "too_many";
    });
  } catch {
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
  // 同じ端末で別のアカウントに切り替えたときなど。端末側で新しい id を作り直して、もう一度登録する
  if (result === "id_taken") return NextResponse.json({ error: "id_taken" }, { status: 409 });
  if (result === "too_many") return NextResponse.json({ error: "too_many_devices" }, { status: 429 });
  return NextResponse.json({ ok: true });
}

// 他端末の「ログアウトさせる」指示が出ているか
export async function GET(request: Request) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sid = new URL(request.url).searchParams.get("sid") ?? "";
  if (!SID.test(sid)) return NextResponse.json({ should_logout: false });
  const rows = await asUser(user.id, (sql) => sql<{ should_logout: boolean }[]>`select should_logout from auth_app.sessions where id = ${sid} and user_id = ${user.id}`);
  return NextResponse.json({ should_logout: rows[0]?.should_logout === true }, { headers: { "Cache-Control": "private, no-store" } });
}
