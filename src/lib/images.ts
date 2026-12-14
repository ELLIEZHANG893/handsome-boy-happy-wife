export function safeImageSrc(src: string | null | undefined) {
  if (!src) return null;
  if (/^\/api\/media\/[a-zA-Z0-9-]+$/.test(src)) return src;
  if (/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(src) && src.length < 2_200_000) {
    return src;
  }
  return null;
}
