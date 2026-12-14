import { sql } from "@/lib/db";
import { consumeGeneration } from "@/lib/group";
import { fail, guardGroup, json, parseImage, tooLarge } from "@/lib/http";
import { stylist } from "@/lib/stylist";
import { BODY_TYPES, FACE_SHAPES, isSceneId, PHOTO_KEEP_DAYS, SKIN_TONES, VIBES, type BodyType, type FaceShape, type SceneId, type SkinTone, type VibeId } from "@/lib/types";

function oneOf<T extends string>(value: unknown, options: readonly { id: T }[]): T | null {
  return typeof value === "string" && options.some((item) => item.id === value) ? (value as T) : null;
}

export async function POST(req: Request) {
  if (tooLarge(req)) return fail(413, "照片太大了，请换一张小一点的");
  const auth = await guardGroup(req, true);
  if ("error" in auth) return auth.error;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail(400, "请把资料填完整");
  if (body.privacyAck !== true) return fail(400, "请先确认：照片会保存一个月");
  const scene = typeof body.scene === "string" && isSceneId(body.scene) ? (body.scene as SceneId) : null;
  if (!scene) return fail(400, "请先选择场合");
  const face = parseImage(body.face);
  if (!face) return fail(400, "请上传一张光线充足的正面脸部照");
  const half = body.half == null ? null : parseImage(body.half);
  const full = body.full == null ? null : parseImage(body.full);
  if (body.half != null && !half) return fail(400, "半身照请用 JPG 或 PNG");
  if (body.full != null && !full) return fail(400, "全身照请用 JPG 或 PNG");
  const heightCm = Number(body.heightCm);
  const weightKg = Number(body.weightKg);
  if (!(heightCm >= 140 && heightCm <= 220) || !(weightKg >= 35 && weightKg <= 180)) {
    return fail(400, "请填写身高和体重");
  }
  const vibe = oneOf<VibeId>(body.vibe, VIBES);
  const bodyType = oneOf<BodyType>(body.bodyType, BODY_TYPES);
  const skinTone = oneOf<SkinTone>(body.skinTone, SKIN_TONES);
  const faceShape = oneOf<FaceShape>(body.faceShape, FACE_SHAPES);
  const quota = await consumeGeneration(auth.user.id);
  if (!quota) {
    return fail(429, "今天的 3 次免费生成已经用完啦，明天再来给男友挑衣服吧", { code: "quota" });
  }
  try {
    const plan = await stylist.recommend({
      scene,
      vibe,
      heightCm,
      weightKg,
      bodyType,
      skinTone,
      faceShape,
      hasHalf: Boolean(half),
      hasFull: Boolean(full),
    });
    if (plan.mode !== "layers") {
      return json({ plan, quota, subjectId: null });
    }
    const expires = new Date(Date.now() + PHOTO_KEEP_DAYS * 864e5).toISOString();
    const savePhoto = async (image: { mime: string; base64: string }, kind: string) => {
      const id = crypto.randomUUID();
      await sql(
        `insert into photos (id, group_id, created_by, kind, mime, data_base64, expires_at)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [id, auth.group.id, auth.user.id, kind, image.mime, image.base64, expires],
      );
      return id;
    };
    const faceId = await savePhoto(face, "face");
    const halfId = half ? await savePhoto(half, "half") : null;
    const fullId = full ? await savePhoto(full, "full") : null;
    const subjectId = crypto.randomUUID();
    await sql(
      `insert into subjects
        (id, group_id, created_by, scene, vibe, height_cm, weight_kg, body_type, skin_tone, face_shape,
         face_photo_id, half_photo_id, full_photo_id, fit, recommendation)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb)`,
      [
        subjectId,
        auth.group.id,
        auth.user.id,
        scene,
        vibe,
        heightCm,
        weightKg,
        bodyType,
        skinTone,
        faceShape,
        faceId,
        halfId,
        fullId,
        JSON.stringify(plan.fit),
        JSON.stringify(plan),
      ],
    );
    return json({
      subjectId,
      plan,
      quota,
      facePhotoUrl: `/api/media/${faceId}`,
    });
  } catch (error) {
    await sql(
      `update generation_usage set count = greatest(count - 1, 0)
       where user_id = $1 and day = (now() at time zone 'Asia/Shanghai')::date`,
      [auth.user.id],
    );
    console.error("generate failed", error instanceof Error ? error.message : "unknown");
    return fail(500, "生成没有完成，请再试一次");
  }
}
