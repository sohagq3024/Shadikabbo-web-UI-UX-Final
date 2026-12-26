// Maintainer tool: records what the real site looked like when this UI copy was made.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { apiLinks, sha, walk } from './shared.mjs';

const root = path.resolve(import.meta.dirname, '..');
// Optional: the real site's folder, for files that were anonymised in this copy.
const real = process.argv[2];
const files = {}; const texts = {};
for (const file of [...walk(root, 'src'), ...walk(root, 'public')]) {
  const bytes = fs.readFileSync(path.join(root, file));
  const realSha = real ? sha(fs.readFileSync(path.join(real, file))) : sha(bytes);
  files[file] = { sha256: sha(bytes), ...(realSha !== sha(bytes) ? { replitSha256: realSha } : {}), ...(apiLinks(file, bytes).length ? { apiLinks: apiLinks(file, bytes) } : {}) };
  if (/\.(tsx?|css|mjs|json|svg|txt|webmanifest|js|xml)$/.test(file)) texts[file] = bytes.toString('utf8');
}
const packages = Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).dependencies);
fs.writeFileSync(path.join(root, 'handoff/baseline.json'), JSON.stringify({ replitFolder: 'artifacts/shadikabbo', packages, files }, null, 1));
fs.writeFileSync(path.join(root, 'handoff/original-files.json.gz'), gzipSync(JSON.stringify(texts), { level: 9 }));
console.log(Object.keys(files).length, 'files recorded');
