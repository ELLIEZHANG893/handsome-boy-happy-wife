import { loginUser } from "@/lib/auth";
import { fail, sameOrigin, withSession } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "请求被拒绝");
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  const result = await loginUser(String(body?.email ?? ""), String(body?.password ?? ""));
  if ("error" in result) return fail(400, result.error);
  return withSession(result.user.id, { user: result.user });
}
