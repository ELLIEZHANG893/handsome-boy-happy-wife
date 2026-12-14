import type { Metrics } from "./fit";
import { sceneName } from "./types";

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const char of text) {
    const next = line + char;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = char;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 6);
}

export async function renderPoster(options: {
  svg: SVGSVGElement;
  title: string;
  reason: string;
  scene: string;
  pieces: string;
}): Promise<string> {
  const serialized = new XMLSerializer().serializeToString(options.svg);
  const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const image = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1620;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("无法生成海报");
    const sky = ctx.createLinearGradient(0, 0, 0, 1620);
    sky.addColorStop(0, "#F8F1E8");
    sky.addColorStop(0.55, "#F3E2D4");
    sky.addColorStop(1, "#E7CDBB");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1080, 1620);
    ctx.fillStyle = "#C45C48";
    ctx.font = "600 28px 'PingFang SC', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("handsome boy, happy wife", 80, 110);
    ctx.fillStyle = "#241C18";
    ctx.font = "700 72px 'Songti SC', 'Noto Serif CJK SC', 'PingFang SC', serif";
    ctx.fillText("帅男友，幸福妻", 80, 200);
    ctx.fillStyle = "#8A6B5C";
    ctx.font = "500 32px 'PingFang SC', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(sceneName(options.scene), 80, 258);
    const frameX = 180;
    const frameY = 320;
    const frameW = 720;
    const frameH = 860;
    roundRect(ctx, frameX, frameY, frameW, frameH, 40, "#FFF9F4");
    const scale = Math.min(frameW * 0.86 / image.width, frameH * 0.9 / image.height);
    const drawW = image.width * scale;
    const drawH = image.height * scale;
    ctx.drawImage(image, frameX + (frameW - drawW) / 2, frameY + (frameH - drawH) / 2, drawW, drawH);
    ctx.fillStyle = "#241C18";
    ctx.font = "700 48px 'Songti SC', 'Noto Serif CJK SC', 'PingFang SC', serif";
    ctx.fillText(options.title.slice(0, 18), 80, 1260);
    ctx.font = "400 28px 'PingFang SC', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif";
    ctx.fillStyle = "#5C4A42";
    const lines = wrap(ctx, options.reason, 900);
    lines.forEach((line, index) => ctx.fillText(line, 80, 1320 + index * 40));
    ctx.fillStyle = "#8A6B5C";
    ctx.font = "500 26px 'PingFang SC', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif";
    const pieceY = Math.min(1560, 1320 + lines.length * 40 + 20);
    ctx.fillText(options.pieces.slice(0, 42), 80, pieceY);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("人台没有画出来"));
    image.src = url;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

export type PosterFit = Metrics;
