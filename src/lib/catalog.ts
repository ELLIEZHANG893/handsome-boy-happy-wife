import type { HairSpec, LayerId, SceneId, StyleId } from "./types";

export type CatalogItem = {
  id: string;
  name: string;
  category: LayerId;
  styles: StyleId[];
  scenes: SceneId[];
  note: string;
};

export const CATALOG: CatalogItem[] = [
  { id: "top-shirt-white", name: "白衬衫", category: "top", styles: ["ceo", "oldmoney", "hk"], scenes: ["work", "formal", "date"], note: "收进裤腰最利落" },
  { id: "top-knit-cream", name: "米色圆领毛衣", category: "top", styles: ["korean", "oldmoney"], scenes: ["date", "daily"], note: "软、干净、好靠近" },
  { id: "top-hoodie-grey", name: "雾灰宽松卫衣", category: "top", styles: ["sport", "anime", "korean"], scenes: ["sport", "daily"], note: "松弛但不塌" },
  { id: "top-graphic-navy", name: "深色印花 T 恤", category: "top", styles: ["anime", "sport"], scenes: ["daily", "sport"], note: "一点图案就够" },
  { id: "top-shirt-silk", name: "墨色丝质衬衫", category: "top", styles: ["hk", "ceo"], scenes: ["daily", "date", "work"], note: "夜灯下会发亮" },
  { id: "top-polo-stripe", name: "条纹 Polo", category: "top", styles: ["oldmoney", "korean"], scenes: ["formal", "date", "daily"], note: "克制的花纹" },

  { id: "inner-none", name: "不穿内搭", category: "inner", styles: [], scenes: [], note: "领口干净" },
  { id: "inner-tee", name: "白 T", category: "inner", styles: ["korean", "sport", "hk", "anime", "ceo", "oldmoney"], scenes: ["daily", "date", "work", "sport"], note: "万能一层" },
  { id: "inner-turtleneck", name: "高领打底", category: "inner", styles: ["korean", "oldmoney", "ceo"], scenes: ["date", "formal", "work"], note: "把领口收住" },
  { id: "inner-tank", name: "背心", category: "inner", styles: ["sport", "anime"], scenes: ["sport", "daily"], note: "运动时透气" },

  { id: "bottom-jean", name: "直筒牛仔裤", category: "bottom", styles: ["korean", "hk", "anime"], scenes: ["daily", "date"], note: "几乎不挑鞋" },
  { id: "bottom-tailor", name: "西装裤", category: "bottom", styles: ["ceo", "oldmoney"], scenes: ["work", "formal", "date"], note: "一条中线就很精神" },
  { id: "bottom-cargo", name: "工装裤", category: "bottom", styles: ["sport", "anime"], scenes: ["sport", "daily"], note: "口袋是装饰" },
  { id: "bottom-wide", name: "阔腿西裤", category: "bottom", styles: ["oldmoney", "korean"], scenes: ["formal", "date"], note: "走路有风" },
  { id: "bottom-shorts", name: "运动短裤", category: "bottom", styles: ["sport"], scenes: ["sport"], note: "只留给真正运动" },

  { id: "outer-none", name: "不穿外套", category: "outer", styles: [], scenes: [], note: "单穿也很完整" },
  { id: "outer-coat-camel", name: "驼色大衣", category: "outer", styles: ["oldmoney", "korean"], scenes: ["date", "formal", "daily"], note: "晚上降温就披上" },
  { id: "outer-leather", name: "黑皮衣", category: "outer", styles: ["hk", "ceo"], scenes: ["daily", "date"], note: "一点硬气" },
  { id: "outer-bomber", name: "棒球夹克", category: "outer", styles: ["sport", "anime"], scenes: ["sport", "daily"], note: "短、轻、好动" },
  { id: "outer-blazer", name: "黑色西装外套", category: "outer", styles: ["ceo", "oldmoney"], scenes: ["work", "formal"], note: "肩线交给它" },
  { id: "outer-denim", name: "牛仔外套", category: "outer", styles: ["hk", "korean"], scenes: ["daily", "date"], note: "随手一披" },

  { id: "shoes-sneaker", name: "小白鞋", category: "shoes", styles: ["korean", "sport", "anime"], scenes: ["daily", "date", "sport"], note: "干净的结束" },
  { id: "shoes-loafer", name: "乐福鞋", category: "shoes", styles: ["oldmoney", "ceo"], scenes: ["formal", "date", "work"], note: "不系带也正式" },
  { id: "shoes-boot", name: "马丁靴", category: "shoes", styles: ["hk", "anime"], scenes: ["daily", "date"], note: "把裤脚压住" },
  { id: "shoes-runner", name: "运动鞋", category: "shoes", styles: ["sport"], scenes: ["sport"], note: "真正要走路时" },
  { id: "shoes-derby", name: "德比皮鞋", category: "shoes", styles: ["ceo", "oldmoney"], scenes: ["work", "formal"], note: "把整套收住" },

  { id: "acc-none", name: "不戴配饰", category: "accessory", styles: [], scenes: [], note: "留白也好看" },
  { id: "acc-glasses", name: "细框眼镜", category: "accessory", styles: ["korean", "anime", "ceo"], scenes: ["daily", "date", "work"], note: "脸会更清" },
  { id: "acc-chain", name: "细金链", category: "accessory", styles: ["hk"], scenes: ["daily", "date"], note: "只点一下" },
  { id: "acc-watch", name: "手表", category: "accessory", styles: ["oldmoney", "ceo"], scenes: ["work", "formal", "date"], note: "袖口露出来" },
  { id: "acc-cap", name: "棒球帽", category: "accessory", styles: ["sport", "anime"], scenes: ["sport", "daily"], note: "压一点眉" },
  { id: "acc-scarf", name: "浅色围巾", category: "accessory", styles: ["korean", "oldmoney"], scenes: ["date", "formal", "daily"], note: "室内可以拿掉" },
];

export type HairPreset = {
  id: string;
  name: string;
  styles: StyleId[];
  scenes: SceneId[];
  spec: HairSpec;
};

export const HAIR_PRESETS: HairPreset[] = [
  {
    id: "hair-korean",
    name: "韩式微分碎盖",
    styles: ["korean"],
    scenes: ["date", "daily"],
    spec: { color: "#2A2422", highlight: "#6A5648", length: 0.58, bangs: "side", volume: 1.05, wave: 0.18, part: "right" },
  },
  {
    id: "hair-slick",
    name: "侧分油头",
    styles: ["ceo", "oldmoney"],
    scenes: ["work", "formal"],
    spec: { color: "#1C1918", highlight: "#3A342F", length: 0.34, bangs: "side", volume: 0.86, wave: 0.02, part: "left" },
  },
  {
    id: "hair-texture",
    name: "纹理短发",
    styles: ["korean", "hk"],
    scenes: ["daily", "date", "work"],
    spec: { color: "#322924", highlight: "#7A624E", length: 0.42, bangs: "full", volume: 1.08, wave: 0.28, part: "center" },
  },
  {
    id: "hair-hk",
    name: "港风飞机头",
    styles: ["hk", "ceo"],
    scenes: ["daily", "date"],
    spec: { color: "#241F1C", highlight: "#5C4636", length: 0.48, bangs: "none", volume: 1.22, wave: 0.12, part: "center" },
  },
  {
    id: "hair-wolf",
    name: "狼尾",
    styles: ["anime", "hk"],
    scenes: ["daily"],
    spec: { color: "#2E261F", highlight: "#8A6A45", length: 0.86, bangs: "curtain", volume: 1.12, wave: 0.42, part: "center" },
  },
  {
    id: "hair-crop",
    name: "清爽寸头",
    styles: ["sport", "ceo"],
    scenes: ["sport", "work"],
    spec: { color: "#1A1716", highlight: "#3F3834", length: 0.12, bangs: "none", volume: 0.9, wave: 0, part: "center" },
  },
  {
    id: "hair-center",
    name: "微卷中分",
    styles: ["oldmoney", "korean"],
    scenes: ["date", "formal"],
    spec: { color: "#3A2A22", highlight: "#A07858", length: 0.64, bangs: "curtain", volume: 1.02, wave: 0.62, part: "center" },
  },
];

const byId = new Map(CATALOG.map((item) => [item.id, item]));

export function getItem(id: string) {
  return byId.get(id) ?? null;
}

export function isNoneItem(id: string) {
  return id.endsWith("-none") || id === "acc-none";
}

export function itemsIn(category: LayerId) {
  return CATALOG.filter((item) => item.category === category && !isNoneItem(item.id));
}

export function getHair(id: string) {
  return HAIR_PRESETS.find((item) => item.id === id) ?? null;
}

export function hairChoiceFromPreset(id: string) {
  const preset = getHair(id) ?? HAIR_PRESETS[0];
  return { kind: "preset" as const, id: preset.id, name: preset.name, spec: preset.spec };
}
