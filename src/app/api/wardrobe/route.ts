import { sql } from "@/lib/db";
import { fail, guardGroup, json, parseImage } from "@/lib/http";
import { isLayerId, STYLES, type LayerId, type StyleId } from "@/lib/types";

function stylesOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.replace(/^\{|\}$/g, "").split(",").filter(Boolean);
  return [];
}

export async function GET(req: Request) {
  const auth = await guardGroup(req, false);
  if ("error" in auth) return auth.error;
  const rows = await sql<{ id: string; name: string; category: string; styles: unknown; photo_id: string }>(
    "select id, name, category, styles, photo_id from custom_items where group_id = $1 order by created_at desc",
    [auth.group.id],
  );
  return json({
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      styles: stylesOf(row.styles),
      photoUrl: `/api/media/${row.photo_id}`,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await guardGroup(req, true);
  if ("error" in auth) return auth.error;
  const countRows = await sql<{ n: string }>("select count(*)::int as n from custom_items where group_id = $1", [
    auth.group.id,
  ]);
  if (Number(countRows[0]?.n ?? 0) >= 24) return fail(400, "自己上传的单品已经够多了");
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name ?? "").trim().slice(0, 20);
  const category = typeof body?.category === "string" && isLayerId(body.category) ? (body.category as LayerId) : null;
  const image = parseImage(body?.photo);
  if (!name || !category || !image) return fail(400, "请上传单品图片，并写上名字和分类");
  const allowed = new Set(STYLES.map((style) => style.id));
  const styles = Array.isArray(body?.styles)
    ? body.styles.filter((style): style is StyleId => typeof style === "string" && allowed.has(style as StyleId)).slice(0, 6)
    : [];
  const photoId = crypto.randomUUID();
  const itemId = crypto.randomUUID();
  await sql(
    `insert into photos (id, group_id, created_by, kind, mime, data_base64, expires_at)
     values ($1, $2, $3, 'clothing', $4, $5, null)`,
    [photoId, auth.group.id, auth.user.id, image.mime, image.base64],
  );
  await sql(
    `insert into custom_items (id, group_id, created_by, name, category, styles, photo_id)
     values ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
    [itemId, auth.group.id, auth.user.id, name, category, JSON.stringify(styles), photoId],
  );
  return json({
    item: { id: itemId, name, category, styles, photoUrl: `/api/media/${photoId}` },
  });
}
