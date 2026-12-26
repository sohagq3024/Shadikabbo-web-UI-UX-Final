# Task: install a design (UI) update on the Shadikabbo website

This is a LIVE site with real customers. The design is finished. Put the files in place, verify, and report. Do not redesign or refactor.

## Hard rules
1. Create a **Checkpoint** first.
2. This package changes only `artifacts/shadikabbo/src` and `artifacts/shadikabbo/public`. Touch nothing else.
3. No database commands (`drizzle-kit push`, migrate, seed, DROP, ALTER, DELETE). Do not run `scripts/post-merge.sh`.
4. Never print or change **Secrets**. No new packages. Do not edit `package.json` or the lockfile.
5. Do not change the logo, its colours, or the ID card / CV design.
6. Do NOT publish. The owner presses Publish.
7. If a step fails, stop, restore the Checkpoint, and report the exact error.

## STEP 1 - Unpack
Unzip into the project root (the folder with `pnpm-workspace.yaml`). You get `shadikabbo-ui-update/`. Run everything from the project root.

## STEP 2 - Check (changes nothing)
```
node shadikabbo-ui-update/apply.mjs --check
pnpm run typecheck > /tmp/typecheck-before.txt 2>&1 || true
```

## STEP 3A - No CONFLICT
```
node shadikabbo-ui-update/apply.mjs
```

## STEP 3B - Only if a file says CONFLICT
That file was edited on Replit after the design copy was made. The script copied nothing. Copy each `REPLACE` / `NEW` file from `shadikabbo-ui-update/files/<same path>` yourself. For each `CONFLICT` file, do NOT overwrite it: apply its section of `patches/all-changes.patch` by hand and keep the newer code.

## STEP 4 - Verify
```
pnpm run typecheck
pnpm --filter @workspace/shadikabbo run build
```
The build must succeed, with no type error that is not already in `/tmp/typecheck-before.txt`. Restart the development workflows and open the development preview: Home, Profiles, Membership, Login and Register must open without console errors, on desktop and mobile width. Do not log in for the owner or ask for a password.

## STEP 5 - Clean up and report
Delete only `shadikabbo-ui-update/` and its zip. Tell the owner in simple Bangla which files changed, any CONFLICT and how you merged it, the build result, and that they can test and press Publish.
