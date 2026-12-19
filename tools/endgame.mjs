// Node 22.18+. Keep the static site build usable with Python alone.
import { stripTypeScriptTypes } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
const source = readFileSync(new URL('../src/endgame.ts', import.meta.url), 'utf8')
const js = stripTypeScriptTypes(source).replace('export function settle', 'function settle')
  .replace(/ +$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/(?<=\w) {2,}(?=[,()])/g, '').replace(/\) +\{/g, ') {')
writeFileSync(new URL('../src/endgame.js', import.meta.url),
  '// Generated from endgame.ts by node tools/endgame.mjs\n' +
  'var MK_SETTLE = (function () {\n' + js + 'return settle;\n})();\n' +
  'if (typeof module !== "undefined") module.exports = MK_SETTLE;\n')
