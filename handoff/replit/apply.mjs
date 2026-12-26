// Safe file installer. No packages, no network, no database, no Secrets.
//   node apply.mjs --check    only report, change nothing
//   node apply.mjs            copy the files, but only when every file is safe to replace
// Run it from the project root (the folder that contains pnpm-workspace.yaml).
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.cwd();
if (!fs.existsSync(path.join(root, "pnpm-workspace.yaml")) || !fs.existsSync(path.join(root, "artifacts/api-server"))) {
  console.error("STOP: run this from the project root (the folder with pnpm-workspace.yaml).");
  process.exit(1);
}
const hash = (file) => createHash("sha256").update(fs.readFileSync(file, "latin1").replace(/\r\n/g, "\n"), "latin1").digest("hex");
const { files } = JSON.parse(fs.readFileSync(path.join(here, "manifest.json"), "utf8"));
const plan = files.map((file) => {
  const target = path.join(root, file.path);
  const current = fs.existsSync(target) ? hash(target) : null;
  const state = current === file.newSha256 ? "DONE"
    : current === file.originalSha256 ? (current === null ? "NEW" : "REPLACE")
    : "CONFLICT";
  return { ...file, target, state };
});
for (const item of plan) console.log(item.state.padEnd(9), item.path);
const conflicts = plan.filter((item) => item.state === "CONFLICT");
if (conflicts.length) {
  console.log(`\n${conflicts.length} file(s) were edited after this package was made. NOTHING was copied.`);
  console.log("Follow STEP 3B in REPLIT_PROMPT.md: merge those files by hand from patches/all-changes.patch.");
  process.exit(2);
}
if (process.argv.includes("--check")) { console.log("\nAll files are safe to replace."); process.exit(0); }
for (const item of plan.filter((entry) => entry.state !== "DONE")) {
  fs.mkdirSync(path.dirname(item.target), { recursive: true });
  fs.copyFileSync(path.join(here, "files", item.path), item.target);
  if (hash(item.target) !== item.newSha256) { console.error("STOP: copy failed for", item.path); process.exit(1); }
}
console.log("\nAll files are in place.");
