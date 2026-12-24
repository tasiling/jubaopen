const ABC = "abcdefghijkmnpqrstuvwxyz23456789";
// 玩家代號＝裝置鑰匙的雜湊：知道代號算不回鑰匙，所以不能冒充
export async function pidOf(key) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("jubaopen|" + key)));
  let s = "";
  for (let i = 0; i < 18; i++) s += ABC[h[i] & 31];
  return s;
}
export function goodKey(k) { return typeof k === "string" && /^[0-9a-f]{32,96}$/.test(k); }
export function say(d, status = 200) {
  return new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
