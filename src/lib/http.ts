import { NextResponse } from "next/server";
import { createSession, sameOrigin, sessionCookie, userFromRequest, type SessionUser } from "./auth";

export { sameOrigin };
import { groupForUser, type UserGroup } from "./group";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function fail(status: number, message: string, extra?: Record<string, unknown>) {
  return json({ error: message, ...extra }, status);
}

export async function guardWrite(req: Request): Promise<{ user: SessionUser } | { error: NextResponse }> {
  if (!sameOrigin(req)) return { error: fail(403, "请求被拒绝") };
  const user = await userFromRequest(req);
  if (!user) return { error: fail(401, "请先登录") };
  return { user };
}

export async function guardRead(req: Request): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await userFromRequest(req);
  if (!user) return { error: fail(401, "请先登录") };
  return { user };
}

export async function guardGroup(req: Request, write: boolean) {
  const auth = write ? await guardWrite(req) : await guardRead(req);
  if ("error" in auth) return auth;
  const group = await groupForUser(auth.user.id);
  if (!group) return { error: fail(400, "请先创建或加入一个双人小组"), user: auth.user };
  return { user: auth.user, group: group satisfies UserGroup };
}

const MAX_IMAGE_BYTES = 1_400_000;

export function parseImage(input: unknown): { mime: string; base64: string } | null {
  if (!input || typeof input !== "object") return null;
  const mime = (input as { mime?: unknown }).mime;
  const base64 = (input as { base64?: unknown }).base64;
  if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "image/webp") return null;
  if (typeof base64 !== "string") return null;
  const cleaned = base64.replace(/\s/g, "");
  if (!/^[a-z0-9+/=]+$/i.test(cleaned)) return null;
  const size = Math.floor((cleaned.length * 3) / 4);
  if (size < 40 || size > MAX_IMAGE_BYTES) return null;
  return { mime, base64: cleaned };
}

export function tooLarge(req: Request) {
  const length = Number(req.headers.get("content-length") ?? 0);
  return length > 6_000_000;
}

export async function withSession(userId: string, data: unknown, status = 200) {
  const token = await createSession(userId);
  const cookie = sessionCookie(token);
  const response = json(data, status);
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
