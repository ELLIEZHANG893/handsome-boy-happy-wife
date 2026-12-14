import { makeInviteCode } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureSampleOutfit } from "@/lib/group";
import { fail, sameOrigin, withSession } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "请求被拒绝");
  const userId = crypto.randomUUID();
  const groupId = crypto.randomUUID();
  const email = `try-${userId}@demo.handsome.local`;
  let code = makeInviteCode();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const taken = await sql("select id from groups where invite_code = $1", [code]);
    if (!taken.length) break;
    code = makeInviteCode();
  }
  await sql(
    "insert into users (id, email, display_name, password_hash, is_demo) values ($1, $2, $3, $4, true)",
    [userId, email, "体验", "locked"],
  );
  await sql("insert into groups (id, name, invite_code, created_by) values ($1, $2, $3, $4)", [
    groupId,
    "我的穿搭小组",
    code,
    userId,
  ]);
  await sql("insert into group_members (group_id, user_id, role) values ($1, $2, 'owner')", [groupId, userId]);
  await ensureSampleOutfit(groupId, userId);
  return withSession(userId, { ok: true });
}
