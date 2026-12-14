import { sql } from "@/lib/db";
import { fail, guardGroup, json } from "@/lib/http";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await guardGroup(req, false);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const rows = await sql<{
    id: string;
    scene: string;
    recommendation: unknown;
    fit: unknown;
    face_photo_id: string | null;
    expires_at: string | null;
  }>(
    `select s.id, s.scene, s.recommendation, s.fit, s.face_photo_id, p.expires_at
     from subjects s
     left join photos p on p.id = s.face_photo_id
     where s.id = $1 and s.group_id = $2`,
    [id, auth.group.id],
  );
  const subject = rows[0];
  if (!subject) return fail(404, "找不到这次生成");
  const live = subject.face_photo_id && (!subject.expires_at || new Date(subject.expires_at).getTime() > Date.now());
  return json({
    subject: {
      id: subject.id,
      scene: subject.scene,
      plan: subject.recommendation,
      fit: subject.fit,
      facePhotoUrl: live ? `/api/media/${subject.face_photo_id}` : null,
    },
  });
}
