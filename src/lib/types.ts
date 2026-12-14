export const LAYERS = ["top", "inner", "bottom", "outer", "shoes", "accessory"] as const;
export type LayerId = (typeof LAYERS)[number];

export const LAYER_LABELS: Record<LayerId, string> = {
  top: "上衣",
  inner: "内搭",
  bottom: "下装",
  outer: "外套",
  shoes: "鞋子",
  accessory: "配饰",
};

/** Add a style here and tag items with its id. The filters and recommendations pick it up. */
export const STYLES = [
  { id: "korean", name: "韩男风" },
  { id: "sport", name: "欧美运动风" },
  { id: "anime", name: "二次元宅男风" },
  { id: "ceo", name: "霸总风" },
  { id: "hk", name: "港风" },
  { id: "oldmoney", name: "老钱风" },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];

export const SCENES = [
  { id: "daily", name: "日常", hint: "出门、逛街、见朋友" },
  { id: "date", name: "约会", hint: "吃饭、看电影、散步" },
  { id: "work", name: "上班", hint: "办公室、见客户" },
  { id: "sport", name: "运动", hint: "健身房、打球、跑步" },
  { id: "formal", name: "正式场合", hint: "典礼、宴请、重要见面" },
] as const;
export type SceneId = (typeof SCENES)[number]["id"];

export const VIBES = [
  { id: "fresh", name: "清爽" },
  { id: "gentle", name: "温柔" },
  { id: "sharp", name: "有型" },
  { id: "casual", name: "随性" },
] as const;
export type VibeId = (typeof VIBES)[number]["id"];

export const BODY_TYPES = [
  { id: "slim", name: "偏瘦" },
  { id: "regular", name: "标准" },
  { id: "broad", name: "肩宽" },
  { id: "solid", name: "微壮" },
  { id: "longleg", name: "腿长" },
] as const;
export type BodyType = (typeof BODY_TYPES)[number]["id"];

export const SKIN_TONES = [
  { id: "cool", name: "冷白" },
  { id: "natural", name: "自然" },
  { id: "wheat", name: "小麦" },
  { id: "bronze", name: "古铜" },
] as const;
export type SkinTone = (typeof SKIN_TONES)[number]["id"];

export const FACE_SHAPES = [
  { id: "round", name: "圆脸" },
  { id: "square", name: "方脸" },
  { id: "long", name: "长脸" },
  { id: "oval", name: "鹅蛋脸" },
  { id: "diamond", name: "菱形脸" },
] as const;
export type FaceShape = (typeof FACE_SHAPES)[number]["id"];

export type HairSpec = {
  color: string;
  highlight: string;
  /** 0 is a crop, 1 reaches the neck. */
  length: number;
  bangs: "none" | "side" | "full" | "curtain";
  volume: number;
  wave: number;
  part: "left" | "center" | "right";
};

export type HairChoice = {
  kind: "preset" | "generated" | "image";
  id?: string;
  name: string;
  spec?: HairSpec;
  imageUrl?: string;
};

export type LayerMap = Record<LayerId, string>;

export const DAILY_FREE_GENERATIONS = 3;
export const PHOTO_KEEP_DAYS = 30;

export function sceneName(id: string) {
  return SCENES.find((item) => item.id === id)?.name ?? "穿搭";
}

export function styleName(id: string) {
  return STYLES.find((item) => item.id === id)?.name ?? id;
}

export function isSceneId(value: string): value is SceneId {
  return SCENES.some((item) => item.id === value);
}

export function isLayerId(value: string): value is LayerId {
  return (LAYERS as readonly string[]).includes(value);
}
