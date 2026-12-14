import { sql } from "@/lib/db";
import { fail, guardGroup, json } from "@/lib/http";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await guardGroup(req, false);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const rows = await sql<Record<string, unknown>>(
    `select o.id, o.title, o.scene, o.reason, o.layers, o.hair, o.fit, o.height_cm, o.weight_kg,
            o.face_photo_id, o.created_at, u.display_name as author, p.expires_at as face_expires
     from outfits o
     join users u on u.id = o.created_by
     left join photos p on p.id = o.face_photo_id
     where o.id = $1 and o.group_id = $2`,
    [id, auth.group.id],
  );
  const row = rows[0];
  if (!row) return fail(404, "只有小组里的两个人可以看这套穿搭");
  return json({
    outfit: {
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
    },
    group: { name: auth.group.name, inviteCode: auth.group.inviteCode },
  });
}
