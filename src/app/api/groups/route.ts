import { makeInviteCode } from "@/lib/auth";
import { sql } from "@/lib/db";
import { groupForUser } from "@/lib/group";
import { fail, guardWrite, json } from "@/lib/http";

export async function POST(req: Request) {
  const auth = await guardWrite(req);
  if ("error" in auth) return auth.error;
  const existing = await groupForUser(auth.user.id);
  if (existing) return fail(400, "你已经在一个小组里了");
  const body = (await req.json().catch(() => null)) as { name?: string } | null;
  const name = String(body?.name ?? "我们的穿搭小组").trim().slice(0, 24) || "我们的穿搭小组";
  let code = makeInviteCode();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const taken = await sql("select id from groups where invite_code = $1", [code]);
    if (!taken.length) break;
    code = makeInviteCode();
  }
  const id = crypto.randomUUID();
  await sql("insert into groups (id, name, invite_code, created_by) values ($1, $2, $3, $4)", [
    id,
    name,
    code,
    auth.user.id,
  ]);
  await sql("insert into group_members (group_id, user_id, role) values ($1, $2, 'owner')", [id, auth.user.id]);
  return json({ group: await groupForUser(auth.user.id) });
}
