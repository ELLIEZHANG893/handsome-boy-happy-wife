import { clearSessionCookie, destroySession, readCookie, SESSION_COOKIE } from "@/lib/auth";
import { fail, json, sameOrigin } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "请求被拒绝");
  await destroySession(readCookie(req, SESSION_COOKIE));
  const cookie = clearSessionCookie();
  const response = json({ ok: true });
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
