import type { BodyType, FaceShape, SkinTone } from "./types";

export type Metrics = {
  cx: number;
  headCy: number;
  faceRx: number;
  faceRy: number;
  neckTop: number;
  neckBot: number;
  shoulderY: number;
  shoulderW: number;
  chestY: number;
  chestW: number;
  waistY: number;
  waistW: number;
  hipY: number;
  hipW: number;
  thighW: number;
  kneeY: number;
  ankleY: number;
  footY: number;
  skin: string;
  skinDeep: string;
  blush: string;
  lip: string;
};

const SKIN: Record<SkinTone, { skin: string; deep: string; blush: string; lip: string }> = {
  cool: { skin: "#F4D2C3", deep: "#E2B39F", blush: "#F0B3A6", lip: "#C97B74" },
  natural: { skin: "#F0C6A4", deep: "#D9A682", blush: "#E8A08E", lip: "#C47A6C" },
  wheat: { skin: "#E0AE7C", deep: "#C68C5C", blush: "#D49270", lip: "#B56A58" },
  bronze: { skin: "#C48858", deep: "#A67246", blush: "#C47C60", lip: "#A85E4C" },
};

const FACE: Record<FaceShape, { rx: number; ry: number }> = {
  round: { rx: 50, ry: 51 },
  square: { rx: 48, ry: 50 },
  long: { rx: 42, ry: 58 },
  oval: { rx: 45, ry: 55 },
  diamond: { rx: 42, ry: 54 },
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function deriveMetrics(input: {
  heightCm: number;
  weightKg: number;
  bodyType?: BodyType | null;
  skinTone?: SkinTone | null;
  faceShape?: FaceShape | null;
}): Metrics {
  const height = clamp(input.heightCm, 150, 200);
  const weight = clamp(input.weightKg, 45, 130);
  const bmi = weight / (height / 100) ** 2;
  const heightT = (height - 165) / 30;
  let shoulder = 1 + (bmi - 22) * 0.02;
  let waist = 1 + (bmi - 22) * 0.03;
  let hip = 1 + (bmi - 22) * 0.018;
  let leg = 1 + heightT * 0.08;
  if (input.bodyType === "slim") {
    shoulder -= 0.08;
    waist -= 0.1;
    hip -= 0.06;
  }
  if (input.bodyType === "broad") shoulder += 0.12;
  if (input.bodyType === "solid") {
    waist += 0.1;
    hip += 0.06;
    shoulder += 0.04;
  }
  if (input.bodyType === "longleg") leg += 0.1;
  shoulder = clamp(shoulder, 0.82, 1.24);
  waist = clamp(waist, 0.78, 1.3);
  hip = clamp(hip, 0.82, 1.26);
  leg = clamp(leg, 0.9, 1.18);

  const face = FACE[input.faceShape ?? "oval"];
  const skin = SKIN[input.skinTone ?? "natural"];
  const cx = 200;
  const headCy = 132;
  const shoulderY = 196;
  const waistY = 352;
  const hipY = 398;
  const baseLeg = 308 * leg;
  const ankleY = hipY + baseLeg;
  const kneeY = hipY + baseLeg * 0.52;

  return {
    cx,
    headCy,
    faceRx: face.rx,
    faceRy: face.ry,
    neckTop: headCy + face.ry - 8,
    neckBot: shoulderY + 6,
    shoulderY,
    shoulderW: 88 * shoulder,
    chestY: 272,
    chestW: 76 * (shoulder * 0.55 + waist * 0.45),
    waistY,
    waistW: 58 * waist,
    hipY,
    hipW: 72 * hip,
    thighW: 34 * hip,
    kneeY,
    ankleY,
    footY: ankleY + 22,
    skin: skin.skin,
    skinDeep: skin.deep,
    blush: skin.blush,
    lip: skin.lip,
  };
}

export const PREVIEW_METRICS = deriveMetrics({
  heightCm: 178,
  weightKg: 70,
  bodyType: "regular",
  skinTone: "natural",
  faceShape: "oval",
});

export function viewHeight(metrics: Metrics) {
  return Math.ceil(metrics.footY + 48);
}
