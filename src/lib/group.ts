import { hairChoiceFromPreset } from "./catalog";
import { sql } from "./db";
import { recommendLook } from "./recommend";
import type { SessionUser } from "./auth";
import type { HairChoice, LayerMap } from "./types";

export type Member = { id: string; displayName: string; role: string };

export type UserGroup = {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
};

type GroupRow = { id: string; name: string; invite_code: string; role: string };

export async function groupForUser(userId: string): Promise<UserGroup | null> {
  const rows = await sql<GroupRow>(
    `select g.id, g.name, g.invite_code, gm.role
     from group_members gm
     join groups g on g.id = gm.group_id
     where gm.user_id = $1`,
    [userId],
  );
  const group = rows[0];
  if (!group) return null;
  const members = await sql<{ id: string; display_name: string; role: string }>(
    `select u.id, u.display_name, gm.role
     from group_members gm
     join users u on u.id = gm.user_id
     where gm.group_id = $1
     order by gm.joined_at`,
    [group.id],
  );
  return {
    id: group.id,
    name: group.name,
    inviteCode: group.invite_code,
    members: members.map((member) => ({
      id: member.id,
      displayName: member.display_name,
      role: member.role,
    })),
  };
}

export async function ensureSampleOutfit(groupId: string, userId: string) {
  const existing = await sql<{ id: string }>("select id from outfits where group_id = $1 limit 1", [groupId]);
  if (existing.length) return;
  const plan = recommendLook({
    scene: "date",
    vibe: "fresh",
    heightCm: 178,
    weightKg: 70,
    bodyType: "regular",
    skinTone: "natural",
    faceShape: "oval",
    hasHalf: false,
    hasFull: false,
  });
  if (plan.mode !== "layers") return;
  await sql(
    `insert into outfits
      (id, group_id, subject_id, created_by, title, scene, reason, layers, hair, fit, height_cm, weight_kg, face_photo_id)
     values ($1, $2, null, $3, $4, 'date', $5, $6::jsonb, $7::jsonb, $8::jsonb, 178, 70, null)
     on conflict (id) do nothing`,
    [
      crypto.randomUUID(),
      groupId,
      userId,
      plan.best.title,
      plan.best.reason,
      JSON.stringify(plan.best.layers),
      JSON.stringify(plan.best.hair),
      JSON.stringify(plan.fit),
    ],
  );
}

export async function quotaFor(userId: string) {
  const rows = await sql<{ count: number }>(
    `select count from generation_usage
     where user_id = $1 and day = (now() at time zone 'Asia/Shanghai')::date`,
    [userId],
  );
  const used = Number(rows[0]?.count ?? 0);
  const limit = 3;
  return { limit, used, left: Math.max(0, limit - used) };
}

export async function consumeGeneration(userId: string) {
  const rows = await sql<{ count: number }>(
    `insert into generation_usage (user_id, day, count)
     values ($1, (now() at time zone 'Asia/Shanghai')::date, 1)
     on conflict (user_id, day)
     do update set count = generation_usage.count + 1
     where generation_usage.count < 3
     returning count`,
    [userId],
  );
  if (!rows.length) return null;
  const used = Number(rows[0].count);
  return { limit: 3, used, left: Math.max(0, 3 - used) };
}

export function publicUser(user: SessionUser) {
  return {
    id: user.id,
    email: user.isDemo ? "" : user.email,
    displayName: user.displayName,
    isDemo: user.isDemo,
  };
}

export function asLayers(value: unknown): LayerMap | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const keys = ["top", "inner", "bottom", "outer", "shoes", "accessory"] as const;
  const layers = {} as LayerMap;
  for (const key of keys) {
    if (typeof record[key] !== "string" || record[key].length > 80) return null;
    layers[key] = record[key];
  }
  return layers;
}

export function asHair(value: unknown): HairChoice | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.kind === "image" && typeof record.imageUrl === "string" && typeof record.name === "string") {
    return { kind: "image", name: record.name.slice(0, 40), imageUrl: record.imageUrl };
  }
  if ((record.kind === "preset" || record.kind === "generated") && record.spec && typeof record.name === "string") {
    const spec = record.spec as Record<string, unknown>;
    if (typeof spec.color !== "string" || typeof spec.length !== "number") return null;
    return {
      kind: record.kind,
      id: typeof record.id === "string" ? record.id : undefined,
      name: record.name.slice(0, 40),
      spec: {
        color: String(spec.color).slice(0, 20),
        highlight: String(spec.highlight ?? spec.color).slice(0, 20),
        length: Number(spec.length),
        bangs: spec.bangs === "side" || spec.bangs === "full" || spec.bangs === "curtain" ? spec.bangs : "none",
        volume: Number(spec.volume ?? 1),
        wave: Number(spec.wave ?? 0),
        part: spec.part === "left" || spec.part === "right" ? spec.part : "center",
      },
    };
  }
  if (typeof record.id === "string") return hairChoiceFromPreset(record.id);
  return null;
}

export const SAMPLE_HAIR = hairChoiceFromPreset("hair-korean");
