// Converte i link assoluti ("/portfolio/") in relativi ("portfolio.html") per l'anteprima statica.
// Uso: node scripts/relativize.mjs dist-preview
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, posix } from 'node:path';

const root = process.argv[2] || 'dist-preview';
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(root);

function target(abs) {
  // abs: "/x/y/" | "/x/y" | "/" | "/img/a.svg"
  let [path, frag = ''] = abs.split(/(?=[#?])/);
  if (path === '/' || path === '') path = '/index.html';
  else if (path.endsWith('/')) {
    const base = path.slice(0, -1);
    path = existsSync(join(root, base + '.html')) ? base + '.html' : base + '/index.html';
  } else if (!posix.extname(path)) path = existsSync(join(root, path + '.html')) ? path + '.html' : path;
  return { path, frag };
}
function rel(fromFile, abs) {
  const { path, frag } = target(abs);
  let r = relative(dirname(fromFile), join(root, path)).split('\\').join('/');
  if (!r.startsWith('.')) r = './' + r;
  return r + frag;
}

for (const f of files) {
  if (!/\.(html|css)$/.test(f)) continue;
  let s = readFileSync(f, 'utf8');
  s = s.replace(/(href|src|content)="(\/(?!\/)[^"]*)"/g, (m, a, v) => (a === 'content' && !v.startsWith('/img/')) ? m : `${a}="${rel(f, v)}"`);
  s = s.replace(/url\((['"]?)(\/(?!\/)[^)'"]+)\1\)/g, (m, q, v) => `url(${q}${rel(f, v)}${q})`);
  writeFileSync(f, s);
}
console.log('relativize: ok', files.length, 'file');
