// 玩家自己上傳的頭像：只收 240×240 的 WebP 或 JPEG（手機上已經重新存成小圖），代號要和圖片內容的雜湊對得上
const ABC = "abcdefghijkmnpqrstuvwxyz23456789", SIZE = 240, MIN = 100, MAX = 24400;
export const isUp = (a) => typeof a === "string" && /^up-[a-z0-9]{12}$/.test(a);
export const CODE = /^\/hall\/av\/u\/(\d{6})\/(up-[a-z0-9]{12})$/;

// 看檔案內容判斷格式和尺寸，不相信送來的人說的
export function kind(b) {
  const s = (i, n) => String.fromCharCode(...b.subarray(i, i + n)), be = (i) => (b[i] << 8) | b[i + 1], le = (i) => b[i] | (b[i + 1] << 8);
  if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") {
    const t = s(12, 4);
    if (t === "VP8 " && b[23] === 0x9d && b[24] === 1 && b[25] === 0x2a) return { type: "image/webp", w: le(26) & 16383, h: le(28) & 16383 };
    if (t === "VP8L" && b[20] === 0x2f) return { type: "image/webp", w: 1 + (le(21) & 16383), h: 1 + (((b[22] >> 6) | (b[23] << 2) | (b[24] << 10)) & 16383) };
    if (t === "VP8X" && !(b[20] & 2)) return { type: "image/webp", w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) }; // 不收動畫
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    for (let i = 2; i + 9 < b.length; ) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { type: "image/jpeg", w: be(i + 7), h: be(i + 5) };
      if (m === 0xd9 || m === 0xda) return null;
      i += 2 + be(i + 2);
    }
  }
  return null;
}
// 回傳 { type, b }，不合格就回傳說明文字
export async function check(code, d) {
  if (!isUp(code) || typeof d !== "string" || d.length < MIN || d.length > (MAX * 4) / 3 + 8 || !/^[\w+/]+={0,2}$/.test(d)) return "照片的資料不完整，請再試一次";
  let b;
  try { b = Uint8Array.from(atob(d), (c) => c.charCodeAt(0)); } catch (e) { return "照片的資料不完整，請再試一次"; }
  const k = b.length <= MAX && kind(b);
  if (!k || k.w !== SIZE || k.h !== SIZE) return "這張照片的格式不對，請重新選一次";
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", b));
  let a = "up-";
  for (let i = 0; i < 12; i++) a += ABC[h[i] & 31];
  return a === code ? { type: k.type, b } : "照片的資料不完整，請再試一次";
}
