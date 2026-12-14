import { sql } from "@/lib/db";
import { groupForUser } from "@/lib/group";
import { fail, guardWrite, json } from "@/lib/http";

export async function POST(req: Request) {
  const auth = await guardWrite(req);
  if ("error" in auth) return auth.error;
  const body = (await req.json().catch(() => null)) as { code?: string } | null;
  const code = String(body?.code ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return fail(400, "请输入邀请码");
  const groups = await sql<{ id: string }>("select id from groups where invite_code = $1", [code]);
  const group = groups[0];
  if (!group) return fail(404, "没有这个邀请码");
  const members = await sql<{ user_id: string }>("select user_id from group_members where group_id = $1", [group.id]);
  if (members.some((member) => member.user_id === auth.user.id)) {
    return json({ group: await groupForUser(auth.user.id) });
  }
  if (members.length >= 2) return fail(400, "这个小组已经有两个人了");
  const mine = await groupForUser(auth.user.id);
  if (mine) return fail(400, "你已经在一个小组里了");
  await sql("insert into group_members (group_id, user_id, role) values ($1, $2, 'member')", [group.id, auth.user.id]);
  return json({ group: await groupForUser(auth.user.id) });
}
