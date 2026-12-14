import { sql } from "@/lib/db";
import { ensureSampleOutfit } from "@/lib/group";
import { fail, sameOrigin, withSession } from "@/lib/http";

const DEMO_IDS = new Set(["user-xiaomei", "user-akai"]);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "请求被拒绝");
  const body = (await req.json().catch(() => null)) as { who?: string } | null;
  const id = body?.who === "akai" ? "user-akai" : body?.who === "xiaomei" ? "user-xiaomei" : "";
  if (!DEMO_IDS.has(id)) return fail(400, "没有这个示例身份");
  const rows = await sql<{ id: string }>("select id from users where id = $1 and is_demo = true", [id]);
  if (!rows[0]) return fail(404, "示例小组还没准备好");
  await ensureSampleOutfit("group-demo", "user-xiaomei");
  return withSession(id, { ok: true });
}
