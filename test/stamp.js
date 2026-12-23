// One version for every script and style, so a browser never mixes an old file with a new page. Run `npm run stamp` before publishing
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const root = path.join(import.meta.dirname, '..'), pub = fs.existsSync(path.join(root, 'public')) ? path.join(root, 'public') : root;
const files = fs.readdirSync(pub, { recursive: true }).filter(f => /\.(js|css|html)$/.test(f) && !/^(test|node_modules|\.git)\b/.test(f)).sort();
const REF = /(['"])(\.?\/(?!sw\.js)[\w-]+\.(?:js|css))(?:\?v=\w+)?\1/g, NAME = /'exposure-\w+'/;
const bare = (f, s) => { s = s.replace(REF, '$1$2$1'); return f === 'sw.js' ? s.replace(NAME, "'exposure-0'") : s; };
export const stamp = write => {
  const all = files.map(f => [f, fs.readFileSync(path.join(pub, f), 'utf8')]), h = createHash('sha256'); for (const [f, s] of all) h.update(f + '\0' + bare(f, s) + '\0'); const v = h.digest('hex').slice(0, 10), old = [];
  for (const [f, s] of all) { let n = s.replace(REF, `$1$2?v=${v}$1`); if (f === 'sw.js') n = n.replace(NAME, `'exposure-${v}'`); if (n !== s) { old.push(f); if (write) fs.writeFileSync(path.join(pub, f), n); } }
  return { v, old };
};
if (process.argv[1] === import.meta.filename) { const r = stamp(true); console.log(`Version ${r.v}, ${r.old.length} files changed`); }
