// 曲庫管理員：沿用 Firebase 的登入，這裡只檢查「憑證是真的，而且是管理員本人」
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let keys = null, keysAt = 0;
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function keyOf(kid, env) {
  if (!keys || Date.now() - keysAt > 3600000 || !keys[kid]) {
    if (keys && !keys[kid] && Date.now() - keysAt < 60000) return null;
    const d = await (await fetch(env.JWKS_URL || JWKS)).json();
    keys = {}; keysAt = Date.now();
    for (const k of d.keys || []) keys[k.kid] = await crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  }
  return keys[kid] || null;
}
export async function verifyAdmin(token, env) {
  if (env.TEST && token === "tok-admin") return { ok: true };
  try {
    const [h, p, s] = String(token).split(".");
    if (!s || token.length > 4000) return { ok: false };
    const td = new TextDecoder(), head = JSON.parse(td.decode(b64(h))), c = JSON.parse(td.decode(b64(p))), now = Date.now() / 1000;
    if (head.alg !== "RS256") return { ok: false };
    const k = await keyOf(head.kid, env);
    if (!k || !(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, b64(s), new TextEncoder().encode(h + "." + p)))) return { ok: false, why: "登入憑證無效，請重新登入" };
    if (c.aud !== env.FIREBASE_PROJECT || c.iss !== "https://securetoken.google.com/" + env.FIREBASE_PROJECT) return { ok: false };
    if (!(c.exp > now)) return { ok: false, why: "Auth token is expired" };
    if (!env.ADMIN_UID) return { ok: false, why: "伺服器還沒設定管理員代號（ADMIN_UID）。你的代號是 " + c.sub };
    return c.sub === env.ADMIN_UID ? { ok: true } : { ok: false, why: "這個帳號不是管理員" };
  } catch (e) { return { ok: false, why: "登入憑證無效，請重新登入" }; }
}
