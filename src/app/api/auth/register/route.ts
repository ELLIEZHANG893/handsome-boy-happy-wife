import { registerUser } from "@/lib/auth";
import { fail, json, sameOrigin, tooLarge, withSession } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "请求被拒绝");
  if (tooLarge(req)) return fail(413, "内容太大了");
  const body = (await req.json().catch(() => null)) as {
    email?: string;
    password?: string;
    displayName?: string;
  } | null;
  if (!body) return fail(400, "请把资料填完整");
  const result = await registerUser({
    email: String(body.email ?? ""),
    password: String(body.password ?? ""),
    displayName: String(body.displayName ?? ""),
  });
  if ("error" in result) return fail(400, result.error);
  return withSession(result.user.id, { user: result.user });
}
