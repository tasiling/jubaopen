/**
 * 把引擎打包成一個瀏覽器檔案：node tools/build-site.ts ../src/mystery/engine.js
 * 目標是 Safari 12，舊 iPhone 也能執行。產物不要手動修改，改引擎後重新打包。
 */
import { build } from 'esbuild';
import { join } from 'node:path';
import { ENGINE_VERSION } from '../engine/versions.ts';
import { DEFAULT_PACK } from '../engine/world/packs/index.ts';

const out = process.argv[2];
if (out === undefined) { console.error('用法：node tools/build-site.ts <輸出檔>'); process.exit(2); }
await build({
  entryPoints: [join(import.meta.dirname, 'site-entry.ts')],
  bundle: true, minify: true, charset: 'utf8', format: 'iife', globalName: 'MK_PME', platform: 'browser', target: ['safari12', 'chrome80'],
  outfile: out, legalComments: 'none',
  banner: { js: `// 推理案件引擎 ${ENGINE_VERSION}（世界包 ${DEFAULT_PACK.id}@${DEFAULT_PACK.version}）。由 pme/ 打包產生，不要手動修改；重新打包：cd pme && npm run site` },
  footer: { js: 'if (typeof module !== "undefined") module.exports = MK_PME;' },
});
console.log(`已寫出 ${out}`);
