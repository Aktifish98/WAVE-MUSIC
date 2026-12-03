import type { Track } from "@/types/music";
export async function searchYouTube(query: string): Promise<Track[]> {
  const response = await fetch(`/api/youtube/search?q=${encodeURIComponent(query)}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Pencarian gagal");
  return data.items as Track[];
}