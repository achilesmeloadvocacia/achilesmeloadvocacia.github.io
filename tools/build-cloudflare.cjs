// Cloudflare build: publish only site assets, not repository maintenance files.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0').filter(Boolean);
const allowed = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.svg', '.ico', '.woff', '.woff2', '.webmanifest']);
const paths = tracked.filter(p => {
  const parts = p.split('/');
  if (parts.some(s => s.startsWith('.')) || ['tools', 'teste', 'dist'].includes(parts[0])) return false;
  return allowed.has(path.extname(p).toLowerCase())
    || p === 'robots.txt' || p === 'sitemap.xml'
    || /^assets\/fonts\/LICENSE-[^/]+\.txt$/.test(p);
});
for (const required of ['index.html', 'sitemap.xml', 'robots.txt']) {
  if (!paths.includes(required)) throw new Error('Missing required static file: ' + required);
}
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const p of paths) {
  const source = path.join(root, p);
  const dest = path.join(out, p);
  if (!fs.lstatSync(source).isFile()) throw new Error('Unexpected asset type: ' + p);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(source, dest);
}
// Preserve indexed slash URLs and literal .html URLs from GitHub Pages.
const rules = ['/ /index.html 200', '/index.html / 301'];
for (const p of paths.filter(p => p.endsWith('/index.html')).sort()) {
  const dir = '/' + p.slice(0, -'index.html'.length);
  rules.push(dir + ' /' + p + ' 200', dir.slice(0, -1) + ' ' + dir + ' 301', '/' + p + ' ' + dir + ' 301');
}
fs.writeFileSync(path.join(out, '_redirects'), rules.join('\n') + '\n');
console.log('Prepared ' + paths.length + ' public assets and ' + rules.length + ' URL rules.');
