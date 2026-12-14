export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(path, { ...init, headers, credentials: "same-origin" });
  const data = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!response.ok) throw new ApiError(data.error || "请求失败", response.status, data.code);
  return data as T;
}

export async function fileToImage(file: File): Promise<{ mime: string; base64: string; preview: string }> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new ApiError("请上传 JPG 或 PNG 照片", 400);
  }
  const bitmap = await loadBitmap(file);
  const maxSide = 1280;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ApiError("这张照片读不了", 400);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  let quality = 0.86;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length > 1_700_000 && quality > 0.5) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  const base64 = dataUrl.split(",")[1] ?? "";
  return { mime: "image/jpeg", base64, preview: dataUrl };
}

function loadBitmap(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ApiError("这张照片读不了，请换一张 JPG", 400));
    };
    image.src = url;
  });
}

export async function blobToDataUrl(url: string) {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) return null;
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("照片读取失败"));
    reader.readAsDataURL(blob);
  });
}

export function notifyQuota() {
  window.dispatchEvent(new Event("hb-quota"));
}
