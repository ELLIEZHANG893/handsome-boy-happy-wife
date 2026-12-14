import { sql } from "@/lib/db";
import { ensureSampleOutfit, groupForUser, publicUser, quotaFor } from "@/lib/group";
import { fail, guardRead, json } from "@/lib/http";

export async function GET(req: Request) {
  const auth = await guardRead(req);
  if ("error" in auth) return auth.error;
  const group = await groupForUser(auth.user.id);
  if (group && (auth.user.id === "user-xiaomei" || auth.user.id === "user-akai" || auth.user.isDemo)) {
    const count = await sql<{ n: string }>("select count(*)::int as n from outfits where group_id = $1", [group.id]);
    if (Number(count[0]?.n ?? 0) === 0) await ensureSampleOutfit(group.id, auth.user.id);
  }
  const quota = await quotaFor(auth.user.id);
  const sandbox =
    auth.user.id === "user-xiaomei" || auth.user.id === "user-akai"
      ? "shared"
      : auth.user.isDemo
        ? "try"
        : "account";
  return json({ user: { ...publicUser(auth.user), sandbox }, group, quota });
}
