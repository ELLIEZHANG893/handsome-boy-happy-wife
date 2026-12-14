import { sql } from "@/lib/db";
import { fail, guardRead } from "@/lib/http";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-zA-Z0-9-]+$/.test(id)) return fail(404, "找不到照片");
  const auth = await guardRead(req);
  if ("error" in auth) return auth.error;
  const rows = await sql<{ mime: string; data_base64: string; expires_at: string | null }>(
    `select p.mime, p.data_base64, p.expires_at
     from photos p
     join group_members gm on gm.group_id = p.group_id
     where p.id = $1 and gm.user_id = $2`,
    [id, auth.user.id],
  );
  const photo = rows[0];
  if (!photo) return fail(404, "找不到照片");
  if (photo.expires_at && new Date(photo.expires_at).getTime() < Date.now()) {
    await sql("delete from photos where id = $1", [id]);
    return fail(404, "这张照片已到期删除");
  }
  if (photo.mime !== "image/jpeg" && photo.mime !== "image/png" && photo.mime !== "image/webp") {
    return fail(404, "找不到照片");
  }
  const bytes = Buffer.from(photo.data_base64, "base64");
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": photo.mime,
      "cache-control": "private, max-age=3600",
      "x-content-type-options": "nosniff",
    },
  });
}
