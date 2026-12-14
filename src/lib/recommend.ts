import { getHair, getItem, HAIR_PRESETS, isNoneItem, itemsIn } from "./catalog";
import { deriveMetrics, type Metrics } from "./fit";
import {
  sceneName,
  type BodyType,
  type FaceShape,
  type HairChoice,
  type LayerId,
  type LayerMap,
  type SceneId,
  type SkinTone,
  type StyleId,
  type VibeId,
} from "./types";

export type StylistInput = {
  scene: SceneId;
  vibe?: VibeId | null;
  heightCm: number;
  weightKg: number;
  bodyType?: BodyType | null;
  skinTone?: SkinTone | null;
  faceShape?: FaceShape | null;
  hasHalf: boolean;
  hasFull: boolean;
};

export type LookRecipe = {
  id: string;
  title: string;
  scenes: SceneId[];
  vibes: VibeId[];
  styles: StyleId[];
  layers: LayerMap;
  hairId: string;
  reason: string;
  structured?: boolean;
};

const RECIPES: LookRecipe[] = [
  {
    id: "date-korean",
    title: "约会 · 韩男清爽",
    scenes: ["date", "daily"],
    vibes: ["fresh", "gentle"],
    styles: ["korean"],
    layers: {
      top: "top-knit-cream",
      inner: "inner-tee",
      bottom: "bottom-jean",
      outer: "outer-coat-camel",
      shoes: "shoes-sneaker",
      accessory: "acc-glasses",
    },
    hairId: "hair-korean",
    reason: "约会不用穿得太用力。米色圆领毛衣配直筒牛仔裤和小白鞋，干净、好靠近；晚上风大就加上驼色大衣。",
  },
  {
    id: "daily-hk",
    title: "日常 · 港风松弛",
    scenes: ["daily"],
    vibes: ["sharp", "casual"],
    styles: ["hk", "korean"],
    layers: {
      top: "top-shirt-silk",
      inner: "inner-tee",
      bottom: "bottom-jean",
      outer: "outer-denim",
      shoes: "shoes-boot",
      accessory: "acc-chain",
    },
    hairId: "hair-hk",
    reason: "日常出门走港风：墨色丝质衬衫配牛仔裤，牛仔外套随手一披，马丁靴把比例拉长，金链只点一下。",
  },
  {
    id: "work-ceo",
    title: "上班 · 霸总利落",
    scenes: ["work", "formal"],
    vibes: ["sharp"],
    styles: ["ceo"],
    structured: true,
    layers: {
      top: "top-shirt-white",
      inner: "inner-tee",
      bottom: "bottom-tailor",
      outer: "outer-blazer",
      shoes: "shoes-derby",
      accessory: "acc-watch",
    },
    hairId: "hair-slick",
    reason: "上班看肩线。白衬衫收进西装裤，黑色西装外套把轮廓立住，德比鞋和手表负责收尾。",
  },
  {
    id: "sport-easy",
    title: "运动 · 欧美利落",
    scenes: ["sport"],
    vibes: ["casual", "fresh"],
    styles: ["sport"],
    layers: {
      top: "top-hoodie-grey",
      inner: "inner-tank",
      bottom: "bottom-cargo",
      outer: "outer-none",
      shoes: "shoes-runner",
      accessory: "acc-cap",
    },
    hairId: "hair-crop",
    reason: "运动场合走欧美运动风：雾灰卫衣配工装裤和运动鞋，帽子轻轻压住，舒服但不会塌。",
  },
  {
    id: "formal-old",
    title: "正式 · 老钱从容",
    scenes: ["formal", "work", "date"],
    vibes: ["gentle", "sharp"],
    styles: ["oldmoney"],
    structured: true,
    layers: {
      top: "top-polo-stripe",
      inner: "inner-turtleneck",
      bottom: "bottom-wide",
      outer: "outer-coat-camel",
      shoes: "shoes-loafer",
      accessory: "acc-watch",
    },
    hairId: "hair-center",
    reason: "正式场合用老钱风：条纹 Polo 配阔腿西裤和乐福鞋，驼色大衣一披，克制，也不用额外张扬。",
  },
  {
    id: "anime-room",
    title: "日常 · 二次元松弛",
    scenes: ["daily", "sport"],
    vibes: ["casual"],
    styles: ["anime", "sport"],
    layers: {
      top: "top-graphic-navy",
      inner: "inner-tank",
      bottom: "bottom-cargo",
      outer: "outer-bomber",
      shoes: "shoes-sneaker",
      accessory: "acc-glasses",
    },
    hairId: "hair-wolf",
    reason: "今天如果只想轻松一点：印花 T 恤、工装裤、棒球夹克和细框眼镜，是一套干净的二次元宅男风。",
  },
  {
    id: "date-gentle",
    title: "约会 · 温柔老钱",
    scenes: ["date", "formal"],
    vibes: ["gentle"],
    styles: ["oldmoney", "korean"],
    structured: true,
    layers: {
      top: "top-shirt-white",
      inner: "inner-turtleneck",
      bottom: "bottom-tailor",
      outer: "outer-none",
      shoes: "shoes-loafer",
      accessory: "acc-scarf",
    },
    hairId: "hair-center",
    reason: "想温柔一点就收成老钱风：白衬衫配西装裤和乐福鞋，围巾在室内可以拿掉，留下一点温度就好。",
  },
];

const SCENE_STYLES: Record<SceneId, StyleId[]> = {
  daily: ["korean", "hk"],
  date: ["korean", "oldmoney"],
  work: ["ceo", "oldmoney"],
  sport: ["sport"],
  formal: ["oldmoney", "ceo"],
};

export type LayerPlan = {
  mode: "layers";
  fit: Metrics;
  confidence: "face" | "half" | "full";
  confidenceNote: string;
  best: {
    id: string;
    title: string;
    reason: string;
    layers: LayerMap;
    hair: HairChoice;
    styles: StyleId[];
  };
  alternatives: Record<LayerId, string[]>;
  hairAlternatives: string[];
};

function bmiOf(input: StylistInput) {
  return input.weightKg / (input.heightCm / 100) ** 2;
}

function scoreRecipe(recipe: LookRecipe, input: StylistInput) {
  let score = 0;
  if (recipe.scenes[0] === input.scene) score += 3;
  if (recipe.scenes.includes(input.scene)) score += 6;
  if (recipe.styles.some((style) => SCENE_STYLES[input.scene].includes(style))) score += 3;
  if (input.vibe && recipe.vibes.includes(input.vibe)) score += 2;
  const bmi = bmiOf(input);
  if ((input.bodyType === "broad" || bmi >= 24) && recipe.structured) score += 1.6;
  if (input.bodyType === "slim" && recipe.styles.includes("korean")) score += 1;
  if (input.bodyType === "longleg" && recipe.layers.bottom === "bottom-wide") score += 0.8;
  if ((input.bodyType === "solid" || bmi >= 27) && recipe.layers.bottom === "bottom-shorts") score -= 4;
  if (input.scene === "sport" && !recipe.scenes.includes("sport")) score -= 3;
  if (input.scene === "formal" && recipe.styles.includes("anime")) score -= 4;
  return score;
}

function itemScore(id: string, recipe: LookRecipe, input: StylistInput) {
  const item = getItem(id);
  if (!item) return -1;
  let score = 0;
  if (item.styles.some((style) => recipe.styles.includes(style))) score += 3;
  if (item.styles.some((style) => SCENE_STYLES[input.scene].includes(style))) score += 2;
  if (item.scenes.includes(input.scene)) score += 2;
  return score;
}

function alternativesFor(recipe: LookRecipe, input: StylistInput): Record<LayerId, string[]> {
  const layers: LayerId[] = ["top", "inner", "bottom", "outer", "shoes", "accessory"];
  const result = {} as Record<LayerId, string[]>;
  for (const layer of layers) {
    const chosen = recipe.layers[layer];
    const ranked = itemsIn(layer)
      .filter((item) => item.id !== chosen)
      .map((item) => ({ id: item.id, score: itemScore(item.id, recipe, input) }))
      .sort((a, b) => b.score - a.score);
    const similar = ranked.filter((item) => item.score >= 2).slice(0, 5);
    const picked = (similar.length >= 3 ? similar : ranked.slice(0, 5)).map((item) => item.id);
    result[layer] = picked;
  }
  return result;
}

function hairAlternatives(recipe: LookRecipe, input: StylistInput) {
  const ranked = HAIR_PRESETS.filter((preset) => preset.id !== recipe.hairId)
    .map((preset) => {
      let score = 0;
      if (preset.styles.some((style) => recipe.styles.includes(style))) score += 3;
      if (preset.scenes.includes(input.scene)) score += 2;
      return { id: preset.id, score };
    })
    .sort((a, b) => b.score - a.score);
  return ranked.slice(0, 4).map((item) => item.id);
}

function confidenceOf(input: StylistInput): LayerPlan["confidence"] {
  if (input.hasFull) return "full";
  if (input.hasHalf) return "half";
  return "face";
}

function buildReason(recipe: LookRecipe, input: StylistInput, confidence: LayerPlan["confidence"]) {
  const measure = `按 ${Math.round(input.heightCm)}cm、${Math.round(input.weightKg)}kg 生成了人台。`;
  const photo =
    confidence === "full"
      ? "你补了全身照，肩线和裤长会按这个比例来贴。"
      : confidence === "half"
        ? "半身照帮我看了肩和腰，下装会比只看脸更稳。"
        : "这次主要依据正脸、身高和体重。再补一张全身照，贴合会更准。";
  const bmi = bmiOf(input);
  const body =
    input.bodyType === "broad" || (bmi >= 24 && input.bodyType !== "slim")
      ? "肩和腰按身形略放开，避免衣服贴太死。"
      : input.bodyType === "slim" || bmi < 19
        ? "身形偏瘦，肩线收得干净，裤长按身高留足。"
        : input.bodyType === "longleg"
          ? "你标了腿长，裤线会往下走，把比例留出来。"
          : "肩、腰、腿都留了一点余量。";
  return `${measure}${photo}${body}${recipe.reason}`;
}

export function recommendLook(input: StylistInput): LayerPlan {
  const ranked = [...RECIPES].sort((a, b) => scoreRecipe(b, input) - scoreRecipe(a, input));
  const recipe = ranked[0];
  const confidence = confidenceOf(input);
  const hair = getHair(recipe.hairId) ?? HAIR_PRESETS[0];
  const fit = deriveMetrics(input);
  return {
    mode: "layers",
    fit,
    confidence,
    confidenceNote:
      confidence === "full"
        ? "已参考全身照，身形判断更准"
        : confidence === "half"
          ? "已参考半身照，肩腰会更准"
          : "目前依据正脸和身高体重，补全身照会更准",
    best: {
      id: recipe.id,
      title: recipe.title,
      reason: buildReason(recipe, input, confidence),
      layers: recipe.layers,
      styles: recipe.styles,
      hair: { kind: "preset", id: hair.id, name: hair.name, spec: hair.spec },
    },
    alternatives: alternativesFor(recipe, input),
    hairAlternatives: hairAlternatives(recipe, input),
  };
}

const HAIR_COLORS = [
  { name: "自然黑", color: "#221E1C", highlight: "#5C4A3C" },
  { name: "深棕", color: "#3A2A22", highlight: "#8A6244" },
  { name: "灰棕", color: "#4A403C", highlight: "#A89078" },
  { name: "冷黑", color: "#1A1C22", highlight: "#596070" },
];

const BANGS = [
  { id: "side" as const, name: "侧分" },
  { id: "full" as const, name: "碎盖" },
  { id: "curtain" as const, name: "中分" },
  { id: "none" as const, name: "无刘海" },
];

export function generateHairSpec(prompt: string | undefined, scene: SceneId): HairChoice {
  const text = (prompt ?? "").trim();
  const salt = `${text}|${scene}|${Date.now() % 997}`;
  let seed = 0;
  for (let i = 0; i < salt.length; i += 1) seed = (seed * 33 + salt.charCodeAt(i)) >>> 0;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let color = HAIR_COLORS[Math.floor(next() * HAIR_COLORS.length)];
  if (/金|棕|栗/.test(text)) color = HAIR_COLORS[1];
  if (/灰|银/.test(text)) color = HAIR_COLORS[2];
  if (/黑/.test(text)) color = HAIR_COLORS[0];
  let length = 0.28 + next() * 0.55;
  if (/寸|短/.test(text)) length = 0.1 + next() * 0.12;
  if (/长|狼尾/.test(text)) length = 0.72 + next() * 0.2;
  let bangs = BANGS[Math.floor(next() * BANGS.length)];
  if (/刘海|碎盖/.test(text)) bangs = BANGS[1];
  if (/中分/.test(text)) bangs = BANGS[2];
  if (/无刘海|背头|油头/.test(text)) bangs = BANGS[3];
  const wave = /卷|烫/.test(text) ? 0.55 + next() * 0.35 : next() * 0.45;
  const volume = /蓬|飞机|高/.test(text) ? 1.15 + next() * 0.1 : 0.9 + next() * 0.25;
  const texture = wave > 0.45 ? "微卷" : volume > 1.12 ? "蓬松" : "纹理";
  const name = `${color.name}${texture}${bangs.name}`;
  return {
    kind: "generated",
    name,
    spec: {
      color: color.color,
      highlight: color.highlight,
      length,
      bangs: bangs.id,
      volume,
      wave,
      part: next() > 0.5 ? "left" : "right",
    },
  };
}

export function describeLayers(layers: LayerMap) {
  const names = (Object.keys(layers) as LayerId[])
    .map((key) => getItem(layers[key]))
    .filter((item) => item && !isNoneItem(item.id))
    .map((item) => item!.name);
  return names.join("、");
}

export function titleFor(scene: SceneId, layers: LayerMap) {
  const top = getItem(layers.top);
  return `${sceneName(scene)} · ${top?.name ?? "一套穿搭"}`;
}
