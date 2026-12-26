// Turns the edited UI project into a package that Replit Agent can install.
//   node handoff/make-replit-package.mjs                       check and build
//   node handoff/make-replit-package.mjs --check               check only
//   node handoff/make-replit-package.mjs --allow src/pwa.ts    allow one locked file (repeatable)
// No packages needed. Output: replit-package/shadikabbo-ui-update/
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { apiLinks, sha, walk } from './shared.mjs';

const here = import.meta.dirname; const root = path.resolve(here, '..');
const baseline = JSON.parse(fs.readFileSync(path.join(here, 'baseline.json'), 'utf8'));
const locks = JSON.parse(fs.readFileSync(path.join(here, 'files-to-lock.json'), 'utf8'));
const allowed = process.argv.flatMap((arg, i, all) => arg === '--allow' ? [all[i + 1]] : []);
const stops = []; const warnings = [];

const current = [...walk(root, 'src'), ...walk(root, 'public')];
if (!current.includes('src/App.tsx')) { console.error('STOP: src/App.tsx is missing. This does not look like the Shadikabbo UI project.'); process.exit(1); }
const read = (file) => fs.readFileSync(path.join(root, file));
const changed = current.filter((file) => baseline.files[file]?.sha256 !== sha(read(file)));
const removed = Object.keys(baseline.files).filter((file) => !current.includes(file));

for (const file of [...changed, ...removed]) {
  if ((locks.exact.includes(file) || locks.startsWith.some((prefix) => file.startsWith(prefix))) && !allowed.includes(file)) stops.push(`LOCKED   ${file} was ${removed.includes(file) ? 'deleted' : 'changed'}. Restore it, or ask the owner and use --allow.`);
}
for (const file of removed) warnings.push(`DELETED  ${file} is gone here. The package never deletes files on Replit.`);
for (const file of changed) {
  if (!/\.(tsx?|css|mjs|js)$/.test(file)) continue;
  const bytes = read(file); const text = bytes.toString('utf8');
  const lost = (baseline.files[file]?.apiLinks || []).filter((link) => !apiLinks(file, bytes).includes(link));
  if (lost.length) stops.push(`SERVER   ${file} no longer uses: ${lost.join(', ')}. A real feature may be disconnected.${allowed.includes(file) ? ' (allowed)' : ''}`);
  for (const match of text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"\n]+)['"]/g)) {
    const name = match[1];
    if (/preview\/|vendor\/|handoff\//.test(name)) stops.push(`IMPORT   ${file} imports preview-only code: ${name}`);
    else if (/^[a-z@]/i.test(name) && !name.startsWith('@/') && /\.(tsx?|mjs|js)$/.test(file)) {
      const pkg = name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/');
      if (![...baseline.packages, '@workspace/api-client-react'].includes(pkg) && !pkg.startsWith('node:') && !text.includes('node:test')) stops.push(`PACKAGE  ${file} uses "${pkg}", which the real site does not have.`);
    }
  }
  if (/GEMINI_API_KEY|process\.env|@google\/genai/.test(text)) stops.push(`SECRET   ${file} mentions an API key or environment variable.`);
}
const effective = stops.filter((line) => !line.endsWith('(allowed)'));
warnings.push(...stops.filter((line) => line.endsWith('(allowed)')));

console.log(`Changed or new files: ${changed.length}`);
for (const file of changed) console.log(`  ${baseline.files[file] ? 'changed' : 'new    '} ${file}`);
for (const line of warnings) console.log(`WARNING  ${line}`);
if (effective.length) { console.log('\nSTOP. Fix these first:'); for (const line of effective) console.log(`  ${line}`); process.exit(2); }
if (!changed.length) { console.log('Nothing to send.'); process.exit(0); }
if (process.argv.includes('--check')) { console.log('\nAll checks passed.'); process.exit(0); }

const name = 'shadikabbo-ui-update'; const out = path.join(root, 'replit-package', name);
fs.rmSync(out, { recursive: true, force: true });
const texts = JSON.parse(gunzipSync(fs.readFileSync(path.join(here, 'original-files.json.gz'))));
const work = path.join(root, 'replit-package/.diff'); fs.rmSync(work, { recursive: true, force: true });
const put = (file, bytes) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); };
const manifest = changed.map((file) => {
  const target = `${baseline.replitFolder}/${file}`; const bytes = read(file);
  put(path.join(out, 'files', target), bytes);
  if (/\.(tsx?|css|mjs|js|json|svg)$/.test(file)) {
    if (texts[file] !== undefined) put(path.join(work, 'a', target), texts[file].replace(/\r\n/g, '\n'));
    put(path.join(work, 'b', target), bytes.toString('utf8').replace(/\r\n/g, '\n'));
  }
  return { path: target, originalSha256: baseline.files[file]?.replitSha256 ?? baseline.files[file]?.sha256 ?? null, newSha256: sha(bytes) };
});
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ files: manifest }, null, 2));
fs.mkdirSync(path.join(work, 'a'), { recursive: true });
const diff = spawnSync('git', ['-c', 'core.autocrlf=false', 'diff', '--no-index', '--no-prefix', 'a', 'b'], { cwd: work, encoding: 'utf8', maxBuffer: 1e9 });
if (diff.stdout) put(path.join(out, 'patches/all-changes.patch'), diff.stdout); else console.log('WARNING  git was not found, so no patch file was made.');
fs.rmSync(work, { recursive: true, force: true });
fs.copyFileSync(path.join(here, 'replit/apply.mjs'), path.join(out, 'apply.mjs'));
fs.copyFileSync(path.join(here, 'replit/REPLIT_PROMPT.md'), path.join(out, 'REPLIT_PROMPT.md'));
console.log(`\nReady: replit-package/${name}  (zip this folder and give it to Replit)`);
