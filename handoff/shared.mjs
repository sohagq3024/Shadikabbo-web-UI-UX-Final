import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

// Line endings are ignored: editors and zips change them without changing the design.
export const sha = (bytes) => createHash('sha256').update(Buffer.from(bytes).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex');

export function walk(root, folder) {
  const start = path.join(root, folder);
  if (!fs.existsSync(start)) return [];
  return fs.readdirSync(start, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')).sort();
}

/** Every place a file talks to the server: imported API helpers and /api/ addresses. */
export function apiLinks(file, bytes) {
  if (!/\.tsx?$/.test(file)) return [];
  const text = Buffer.from(bytes).toString('utf8'); const links = new Set();
  for (const match of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]@workspace\/api-client-react['"]/g)) {
    for (const name of match[1].split(',')) { const clean = name.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]; if (clean) links.add(clean); }
  }
  for (const match of text.matchAll(/['"`](\/api\/[\w/-]+)/g)) links.add(match[1]);
  return [...links].sort();
}
