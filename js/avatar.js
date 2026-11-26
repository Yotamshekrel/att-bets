// Avatar helpers: shrink uploaded photos to a tiny JPEG data URL, and only render safe image sources.

const AVATAR_PX = 128;
const JPEG_QUALITY = 0.82;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const PALETTE = ['#009FDB', '#0057B8', '#2EE59D', '#FF4D7E', '#FFC93C', '#8A5CFF', '#FF8A3D'];

/** Resize + center-crop an image File into a square JPEG data URL (~5–10KB). */
export async function fileToAvatar(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('not-an-image');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('too-large');
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_PX;
  canvas.height = AVATAR_PX;
  canvas.getContext('2d').drawImage(
    bitmap,
    (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
    0, 0, AVATAR_PX, AVATAR_PX,
  );
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Deterministic colorful initials avatar for people without a photo. */
export function initialsAvatar(name = '?') {
  const letter = [...(name.trim() || '?')][0].toUpperCase();
  const color = PALETTE[hash(name) % PALETTE.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="${color}"/><text x="32" y="42" font-family="Rubik,Arial" font-size="30" font-weight="700" text-anchor="middle" fill="#fff">${letter.replace(/[<>&"']/g, '')}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Only allow https URLs and inline raster images; anything else falls back to initials. */
export function safeAvatar(photo, name) {
  if (typeof photo === 'string' && (/^https:\/\//.test(photo) || /^data:image\/(jpeg|png|webp);base64,/.test(photo))) {
    return photo;
  }
  return initialsAvatar(name);
}
