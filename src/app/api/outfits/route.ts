import { getItem } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { asHair, asLayers } from "@/lib/group";
import { fail, guardGroup, json } from "@/lib/http";
import { safeImageSrc } from "@/lib/images";
import { describeLayers, titleFor } from "@/lib/recommend";
import { isSceneId, type SceneId } from "@/lib/types";

async function layerAllowed(id: string, groupId: string) {
  if (getItem(id)) return true;
  if (!id.startsWith("custom:")) return false;
  const customId = id.slice("custom:".length);
  if (!/^[a-zA-Z0-9-]+$/.test(customId)) return false;
  const rows = await sql("select id from custom_items where id = $1 and group_id = $2", [customId, groupId]);
  return rows.length > 0;
}

export async function GET(req: Request) {
  const auth = await guardGroup(req, false);
  if ("error" in auth) return auth.error;
  const rows = await sql<Record<string, unknown>>(
    `select o.id, o.title, o.scene, o.reason, o.layers, o.hair, o.fit, o.height_cm, o.weight_kg,
            o.face_photo_id, o.created_at, u.display_name as author,
            p.expires_at as face_expires
     from outfits o
     join users u on u.id = o.created_by
     left join photos p on p.id = o.face_photo_id
     where o.group_id = $1
     order by o.created_at desc
     limit 80`,
    [auth.group.id],
  );
  return json({
    outfits: rows.map((row) => ({
      id: row.id,
      title: row.title,
      scene: row.scene,
      reason: row.reason,
      layers: row.layers,
      hair: row.hair,
      fit: row.fit,
      heightCm: row.height_cm == null ? null : Number(row.height_cm),
      weightKg: row.weight_kg == null ? null : Number(row.weight_kg),
      author: row.author,
      createdAt: row.created_at,
      facePhotoUrl:
        row.face_photo_id && (!row.face_expires || new Date(String(row.face_expires)).getTime() > Date.now())
          ? `/api/media/${row.face_photo_id}`
          : null,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await guardGroup(req, true);
  if ("error" in auth) return auth.error;
  const countRows = await sql<{ n: string }>("select count(*)::int as n from outfits where group_id = $1", [
    auth.group.id,
  ]);
  if (Number(countRows[0]?.n ?? 0) >= 80) return fail(400, "收藏夹有点满了，先留着最喜欢的几套");
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.subjectId !== "string") return fail(400, "请先生成一套再保存");
  const subjects = await sql<{
    scene: string;
    fit: unknown;
    height_cm: string;
    weight_kg: string;
    face_photo_id: string | null;
  }>("select scene, fit, height_cm, weight_kg, face_photo_id from subjects where id = $1 and group_id = $2", [
    body.subjectId,
    auth.group.id,
  ]);
  const subject = subjects[0];
  if (!subject || !isSceneId(subject.scene)) return fail(404, "找不到这次生成");
  const layers = asLayers(body.layers);
  const hair = asHair(body.hair);
  if (!layers || !hair) return fail(400, "这套穿搭不完整");
  if (hair.kind === "image" && !safeImageSrc(hair.imageUrl)) return fail(400, "发型图片不可用");
  for (const id of Object.values(layers)) {
    if (!(await layerAllowed(id, auth.group.id))) return fail(400, "有一件衣服不在衣橱里");
  }
  const scene = subject.scene as SceneId;
  const title = String(body.title ?? "").trim().slice(0, 30) || titleFor(scene, layers);
  const reason = String(body.reason ?? "").trim().slice(0, 500) || `${title}：${describeLayers(layers)}。`;
  const id = crypto.randomUUID();
  await sql(
    `insert into outfits
      (id, group_id, subject_id, created_by, title, scene, reason, layers, hair, fit, height_cm, weight_kg, face_photo_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11,$12,$13)`,
    [
      id,
      auth.group.id,
      body.subjectId,
      auth.user.id,
      title,
      scene,
      reason,
      JSON.stringify(layers),
      JSON.stringify(hair),
      JSON.stringify(subject.fit),
      subject.height_cm,
      subject.weight_kg,
      subject.face_photo_id,
    ],
  );
  return json({
    outfit: {
      id,
      title,
      scene,
      reason,
      layers,
      hair,
      fit: subject.fit,
      facePhotoUrl: subject.face_photo_id ? `/api/media/${subject.face_photo_id}` : null,
    },
  });
}
