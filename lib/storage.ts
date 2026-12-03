import type { Track } from "@/types/music";
const KEY = "wave-music-data-v1";
type Store = { playlists: {id:string;name:string;tracks:Track[]}[]; liked:Track[]; recent:Track[] };
const empty: Store = { playlists: [], liked: [], recent: [] };
export function loadStore(): Store {
  if (typeof window === "undefined") return empty;
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return empty; }
}
export function saveStore(data: Store) { if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(data)); }