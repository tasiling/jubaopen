// 從 src/logo.js 產生網站小圖示與手機主畫面圖示的 SVG（給 tools/make_icons.py 用）
global.window = {}; global.document = { body: null, addEventListener() {}, getElementById() { return null; } };
require(require("path").resolve(__dirname, "../src/logo.js"));
const fs = require("fs"), out = process.argv[2];
// 網站小圖示：拿掉光暈和閃光，裁掉上方空白，小尺寸才看得清楚
let fav = window.MK_LOGO.standalone()
  .replace(/<circle cx="100" cy="98" r="92" fill="url\(#lg-glow\)"\/>/, "")
  .replace(/<path class="lg-tw[123]"[^>]*\/>/g, "")
  .replace(' viewBox="0 0 200 200">', ' viewBox="12 40 176 160">');
fs.writeFileSync(out + "/favicon.svg", fav);
// 手機圖示：深紫底，圖案縮小一點留邊
const bg = '<rect width="200" height="200" fill="url(#lg-appbg)"/>';
let app = window.MK_LOGO.standalone(bg + '<g transform="translate(14 10) scale(.86)">')
  .replace("</defs>", '<radialGradient id="lg-appbg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#5a1f86"/><stop offset="1" stop-color="#1a0832"/></radialGradient></defs>')
  .replace(/<\/svg>$/, "</g></svg>");
fs.writeFileSync(out + "/app-icon.svg", app);
