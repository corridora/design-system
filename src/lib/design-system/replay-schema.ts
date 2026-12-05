/** Producer/API/passive-renderer contract. Version 1 mutation rows remain readable. */
export const REPLAY_SCHEMA = "2";
export const SNAPSHOT_BYTES = 24 * 1024;
export interface SnapshotNode {
  id: string;
  parent: string;
  tag: string;
  text: string;
  attrs: Record<string, string>;
}

/** Untrusted recordings are bounded before parsing and never treated as HTML. */
export function decodeSnapshot(raw: string): SnapshotNode[] | null {
  if (new TextEncoder().encode(raw).byteLength > SNAPSHOT_BYTES) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > 300) return null;
    const ids = new Set<string>();
    for (const n of parsed) {
      if (
        !n ||
        typeof n !== "object" ||
        typeof n.id !== "string" ||
        !/^[a-zA-Z0-9:-]{1,96}$/.test(n.id) ||
        typeof n.parent !== "string" ||
        !/^[a-zA-Z0-9:-]{0,96}$/.test(n.parent) ||
        typeof n.tag !== "string" ||
        !/^(?:[a-z][a-z0-9-]{0,63}|#text)$/.test(n.tag) ||
        typeof n.text !== "string" ||
        n.text.length > 160 ||
        !n.attrs ||
        typeof n.attrs !== "object" ||
        Array.isArray(n.attrs) ||
        Object.keys(n.attrs).length > 16 ||
        ids.has(n.id) ||
        n.parent === n.id ||
        Object.entries(n.attrs).some(
          ([k, v]) => !/^[a-z-]{1,64}$/.test(k) || typeof v !== "string" || v.length > 512,
        )
      )
        return null;
      // Flat preorder prevents cycles and dangling parent references.
      if (n.parent && !ids.has(n.parent)) return null;
      ids.add(n.id);
    }
    return parsed as SnapshotNode[];
  } catch {
    return null;
  }
}
