import { consumeGeneration } from "@/lib/group";
import { fail, guardGroup, json } from "@/lib/http";
import { stylist } from "@/lib/stylist";
import { isSceneId, type SceneId } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await guardGroup(req, true);
  if ("error" in auth) return auth.error;
  const body = (await req.json().catch(() => null)) as { prompt?: string; scene?: string } | null;
  const scene = body?.scene && isSceneId(body.scene) ? (body.scene as SceneId) : null;
  if (!scene) return fail(400, "请先选择场合");
  const quota = await consumeGeneration(auth.user.id);
  if (!quota) {
    return fail(429, "今天的 3 次免费生成已经用完啦，明天再来给男友挑衣服吧", { code: "quota" });
  }
  const hair = await stylist.generateHair({
    prompt: String(body?.prompt ?? "").slice(0, 80),
    scene,
  });
  return json({ hair, quota });
}
