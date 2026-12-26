export type PreviewRole = 'visitor' | 'free' | 'paid' | 'admin' | 'superadmin';
const KEY = 'shadikabbo-preview-role';
let memory: string | null = null;

// Some embedded previews block storage, so fall back to memory.
export function readRole(): PreviewRole {
  try { memory = sessionStorage.getItem(KEY) ?? memory; } catch { /* storage blocked */ }
  return (memory as PreviewRole | null) ?? 'visitor';
}
export function writeRole(role: string) {
  memory = role;
  try { sessionStorage.setItem(KEY, role); } catch { /* storage blocked */ }
}
