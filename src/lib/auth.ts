import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { sql } from "./db";

const scryptAsync = promisify(scrypt);
export const SESSION_COOKIE = "hb_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  isDemo: boolean;
};

type UserRow = {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  is_demo: boolean;
};

export function isSecureCookie() {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: isSecureCookie(),
      maxAge: 60 * 60 * 24 * SESSION_DAYS,
    },
  };
}

export function clearSessionCookie() {
  return {
    name: SESSION_COOKIE,
    value: "",
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: isSecureCookie(),
      maxAge: 0,
    },
  };
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scryptAsync(password, salt, 32)) as Buffer;
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string) {
  const [kind, salt, hex] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hex) return false;
  const hash = (await scryptAsync(password, salt, 32)) as Buffer;
  const expected = Buffer.from(hex, "hex");
  if (expected.length !== hash.length) return false;
  return timingSafeEqual(expected, hash);
}

export function readCookie(req: Request, name: string) {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await sql("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [
    tokenHash(token),
    userId,
    expires,
  ]);
  return token;
}

export async function destroySession(token: string | null) {
  if (!token) return;
  await sql("delete from sessions where token_hash = $1", [tokenHash(token)]);
}

export async function userFromRequest(req: Request): Promise<SessionUser | null> {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const rows = await sql<UserRow>(
    `select u.id, u.email, u.display_name, u.password_hash, u.is_demo
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [tokenHash(token)],
  );
  const user = rows[0];
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    isDemo: user.is_demo,
  };
}

type AuthResult = { error: string } | { user: SessionUser };

export async function registerUser(input: { email: string; password: string; displayName: string }): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    return { error: "请填写可用的邮箱" as const };
  }
  if (input.password.length < 6 || input.password.length > 72) {
    return { error: "密码至少 6 位" as const };
  }
  if (displayName.length < 1 || displayName.length > 20) {
    return { error: "名字请控制在 1 到 20 个字" as const };
  }
  const existing = await sql("select id, is_demo from users where email = $1", [email]);
  if (existing.length) return { error: "这个邮箱已经注册过了" as const };
  const id = crypto.randomUUID();
  await sql(
    "insert into users (id, email, display_name, password_hash, is_demo) values ($1, $2, $3, $4, false)",
    [id, email, displayName, await hashPassword(input.password)],
  );
  return { user: { id, email, displayName, isDemo: false } };
}

export async function loginUser(emailRaw: string, password: string): Promise<AuthResult> {
  const email = emailRaw.trim().toLowerCase();
  const rows = await sql<UserRow>(
    "select id, email, display_name, password_hash, is_demo from users where email = $1",
    [email],
  );
  const user = rows[0];
  if (!user) return { error: "邮箱或密码不对" as const };
  if (user.is_demo) {
    return { error: "示例账号没有密码，请从首页的体验入口进入" as const };
  }
  if (!(await verifyPassword(password, user.password_hash))) {
    return { error: "邮箱或密码不对" as const };
  }
  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      isDemo: false,
    },
  };
}

export function sameOrigin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = req.headers.get("origin");
  return Boolean(origin) && origin !== "null";
}

export function makeInviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}
