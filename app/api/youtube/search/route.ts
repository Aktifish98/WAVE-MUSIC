import { NextRequest, NextResponse } from "next/server";
const cache = new Map<string, {at:number; data:unknown}>();
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0,100);
  if (q.length < 2) return NextResponse.json({items:[]});
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return NextResponse.json({error:"API key YouTube belum diatur. Isi YOUTUBE_API_KEY di .env.local."},{status:503});
  const cached = cache.get(q.toLowerCase());
  if (cached && Date.now()-cached.at < 10*60*1000) return NextResponse.json(cached.data);
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.search = new URLSearchParams({part:"snippet",type:"video",videoCategoryId:"10",maxResults:"20",q,key}).toString();
  try {
    const upstream = await fetch(url, { next: { revalidate: 0 } });
    const json = await upstream.json();
    if (!upstream.ok) return NextResponse.json({error:json.error?.message || "YouTube API error"},{status:upstream.status});
    const items = (json.items || []).filter((x:any)=>x.id?.videoId).map((x:any)=>({
      id:x.id.videoId, title:x.snippet.title, artist:x.snippet.channelTitle,
      channelTitle:x.snippet.channelTitle,
      thumbnail:x.snippet.thumbnails?.high?.url || x.snippet.thumbnails?.medium?.url || ""
    }));
    const result = {items}; cache.set(q.toLowerCase(),{at:Date.now(),data:result});
    return NextResponse.json(result);
  } catch { return NextResponse.json({error:"Tidak dapat menghubungi YouTube."},{status:502}); }
}