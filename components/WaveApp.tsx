 "use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Home, Search, Library, Heart, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, Plus, Music2, ListMusic, X } from "lucide-react";
import type { Track } from "@/types/music";
import { searchYouTube } from "@/lib/youtube";
import { loadStore, saveStore } from "@/lib/storage";

declare global { interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void; } }
type View = "home" | "search" | "library";
const samples: Track[] = [
 {id:"jfKfPfyJRdk",title:"lofi hip hop radio 📚 - beats to relax / study to",artist:"Lofi Girl",channelTitle:"Lofi Girl",thumbnail:"https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg"},
 {id:"5qap5aO4i9A",title:"lofi hip hop radio - beats to relax / study to",artist:"Lofi Girl",channelTitle:"Lofi Girl",thumbnail:"https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg"},
 {id:"DWcJFNfaw9c",title:"Chillhop Radio - jazzy & lofi hip hop beats",artist:"Chillhop Music",channelTitle:"Chillhop Music",thumbnail:"https://i.ytimg.com/vi/DWcJFNfaw9c/hqdefault.jpg"}
];
export default function WaveApp() {
 const [view,setView]=useState<View>("home"), [query,setQuery]=useState(""), [results,setResults]=useState<Track[]>([]), [loading,setLoading]=useState(false), [error,setError]=useState("");
 const [current,setCurrent]=useState<Track|null>(null), [playing,setPlaying]=useState(false), [duration,setDuration]=useState(0), [time,setTime]=useState(0), [volume,setVolume]=useState(70);
 const [liked,setLiked]=useState<Track[]>([]), [playlists,setPlaylists]=useState<{id:string;name:string;tracks:Track[]}[]>([]), [recent,setRecent]=useState<Track[]>([]);
 const [queue,setQueue]=useState<Track[]>([]), [showQueue,setShowQueue]=useState(false), [ready,setReady]=useState(false);
 const player=useRef<any>(null), host=useRef<HTMLDivElement>(null), poll=useRef<any>(null);
 useEffect(()=>{const s=loadStore();setLiked(s.liked);setPlaylists(s.playlists);setRecent(s.recent);},[]);
 useEffect(()=>{if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});},[]);
 useEffect(()=>{saveStore({liked,playlists,recent});},[liked,playlists,recent]);
 useEffect(()=>{
   if(window.YT?.Player){setReady(true);return;}
   const existing=document.querySelector('script[data-youtube-api]');
   if(!existing){const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.dataset.youtubeApi="true";document.head.appendChild(script);}
   window.onYouTubeIframeAPIReady=()=>setReady(true);
 },[]);
 useEffect(()=>{
   if(!ready||!host.current||player.current)return;
   player.current=new window.YT.Player(host.current,{height:"1",width:"1",videoId:"",playerVars:{autoplay:0,controls:0,playsinline:1,rel:0},events:{
     onReady:(e:any)=>e.target.setVolume(volume),
     onStateChange:(e:any)=>{setPlaying(e.data===window.YT.PlayerState.PLAYING);if(e.data===window.YT.PlayerState.ENDED)next();}
   }});
 },[ready]);
 useEffect(()=>{if(!player.current)return;try{player.current.setVolume(volume);}catch{}},[volume]);
 useEffect(()=>{poll.current=setInterval(()=>{try{if(player.current?.getCurrentTime){setTime(player.current.getCurrentTime()||0);setDuration(player.current.getDuration()||0);}}catch{}},700);return()=>clearInterval(poll.current);},[]);
 const playTrack=useCallback((track:Track,list?:Track[])=>{
   setCurrent(track);setPlaying(true);setRecent(old=>[track,...old.filter(t=>t.id!==track.id)].slice(0,30));
   if(list)setQueue(list.filter(t=>t.id!==track.id));
   try{player.current?.loadVideoById(track.id);}catch{}
 },[]);
 const toggle=()=>{if(!current){playTrack(samples[0],samples);return;}if(playing){player.current?.pauseVideo();setPlaying(false);}else{player.current?.playVideo();setPlaying(true);}};
 const next=()=>{if(!queue.length){setPlaying(false);return;}const [first,...rest]=queue;setQueue(rest);if(first)playTrack(first);};
 const previous=()=>{if(time>3){player.current?.seekTo(0,true);return;}const old=recent.find(t=>t.id!==current?.id);if(old)playTrack(old);};
 const runSearch=async(e?:React.FormEvent)=>{e?.preventDefault();if(query.trim().length<2)return;setView("search");setLoading(true);setError("");try{setResults(await searchYouTube(query.trim()));}catch(err){setError(err instanceof Error?err.message:"Pencarian gagal");setResults([]);}finally{setLoading(false);}};
 const addPlaylist=()=>{const name=window.prompt("Nama playlist:");if(name?.trim())setPlaylists(p=>[...p,{id:crypto.randomUUID(),name:name.trim(),tracks:[]}]);};
 const addToPlaylist=(track:Track)=>{if(!playlists.length){addPlaylist();return;}const target=window.prompt("Masukkan nama playlist:\n"+playlists.map(p=>p.name).join("\n"));if(!target)return;setPlaylists(ps=>ps.map(p=>p.name.toLowerCase()===target.toLowerCase()?{...p,tracks:p.tracks.some(t=>t.id===track.id)?p.tracks:[...p.tracks,track]}:p));};
 const toggleLike=(track:Track)=>setLiked(ls=>ls.some(t=>t.id===track.id)?ls.filter(t=>t.id!==track.id):[track,...ls]);
 const isLiked=(track:Track)=>liked.some(t=>t.id===track.id);
 const shown=useMemo(()=>view==="library"?liked:results,[view,liked,results]);
 const TrackCard=({track}: {track:Track})=><div className="track-card" onDoubleClick={()=>playTrack(track,shown)}><img className="cover" src={track.thumbnail||"/icon.svg"} alt="" /><div className="track-title" title={track.title}>{track.title}</div><div className="track-sub">{track.artist}</div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12}}><button className="icon-btn" aria-label="Like" onClick={()=>toggleLike(track)}><Heart size={18} fill={isLiked(track)?"#1ed760":"none"} color={isLiked(track)?"#1ed760":"currentColor"}/></button><button className="play-btn" aria-label="Play" onClick={()=>playTrack(track,shown)}><Play size={19} fill="currentColor"/></button></div></div>;
 const TrackRow=({track}: {track:Track})=><div className="track-row"><img className="cover" src={track.thumbnail||"/icon.svg"} alt=""/><div className="track-info"><div className="track-title" style={{margin:"0 0 4px"}}>{track.title}</div><div className="track-sub">{track.artist}</div></div><button className="icon-btn" onClick={()=>toggleLike(track)}><Heart size={18} fill={isLiked(track)?"#1ed760":"none"}/></button><button className="icon-btn" onClick={()=>addToPlaylist(track)}><Plus size={18}/></button><button className="icon-btn" onClick={()=>playTrack(track,shown)}><Play size={18}/></button></div>;
 return <><aside className="sidebar"><div className="brand"><span className="brand-mark"><Music2/></span> wave</div><button className={`nav ${view==="home"?"active":""}`} onClick={()=>setView("home")}><Home size={20}/> Home</button><button className={`nav ${view==="search"?"active":""}`} onClick={()=>setView("search")}><Search size={20}/> Search</button><button className={`nav ${view==="library"?"active":""}`} onClick={()=>setView("library")}><Library size={20}/> Your Library</button><div className="side-label">YOUR COLLECTION</div><button className="nav" onClick={addPlaylist}><Plus size={20}/> Create playlist</button><button className="nav" onClick={()=>setView("library")}><Heart size={20}/> Liked Songs</button><div className="side-label">PLAYLISTS</div>{playlists.map(p=><button className="nav" key={p.id} onClick={()=>{setView("library");setResults(p.tracks);}}>{p.name}</button>)}</aside>
 <main className="shell"><div className="main"><header className="topbar"><form className="searchbox" onSubmit={runSearch}><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="What do you want to play?"/><button style={{border:0,background:"transparent"}} aria-label="Search"><span style={{fontWeight:700}}>↵</span></button></form><button className="pill" onClick={addPlaylist}><Plus size={15} style={{display:"inline",marginRight:5}}/> New playlist</button></header>
 {view==="home"&&<><section className="hero"><div className="eyebrow">YOUR SOUNDTRACK STARTS HERE</div><h1>Music for every mood.</h1><p>Temukan lagu favoritmu dari YouTube, susun playlist sendiri, dan bawa musikmu ke mana saja.</p><button className="play-btn" onClick={()=>playTrack(samples[0],samples)}><Play fill="currentColor"/></button></section><div className="section-head"><h2>Made for your day</h2><span className="muted">Quick picks</span></div><div className="cards">{samples.map(t=><TrackCard key={t.id} track={t}/>)}</div><div className="section-head"><h2>Recently played</h2></div>{recent.length?recent.slice(0,5).map(t=><TrackRow key={t.id} track={t}/>):<div className="empty">Lagu yang kamu putar akan muncul di sini.</div>}</>}
 {view==="search"&&<><div className="section-head"><h2>Search</h2></div>{loading?<div className="empty">Mencari lagu di YouTube...</div>:error?<div className="empty">{error}<p>Pastikan YOUTUBE_API_KEY sudah diatur di file .env.local.</p></div>:results.length?<div className="cards">{results.map(t=><TrackCard key={t.id} track={t}/>)}</div>:<div className="empty">Cari lagu, artis, atau album di YouTube.</div>}</>}
 {view==="library"&&<><div className="section-head"><h2>Liked Songs</h2><span className="muted">{liked.length} tracks</span></div>{liked.length?liked.map(t=><TrackRow key={t.id} track={t}/>):<div className="empty"><Heart size={30}/><p>Belum ada lagu favorit. Tekan ikon hati untuk menyimpan lagu.</p></div>}<div className="section-head"><h2>Your playlists</h2><button className="pill" onClick={addPlaylist}>Create playlist</button></div>{playlists.map(p=><section key={p.id} style={{marginBottom:20}}><div className="track-row"><ListMusic/><div className="track-info"><b>{p.name}</b><div className="track-sub">{p.tracks.length} songs</div></div><button className="icon-btn" onClick={()=>setPlaylists(ps=>ps.filter(x=>x.id!==p.id))}><X/></button></div>{p.tracks.map(t=><TrackRow key={t.id} track={t}/>)}</section>)}</>}
 </div></main>
 <nav className="mobile-nav"><button className={`nav ${view==="home"?"active":""}`} onClick={()=>setView("home")}><Home size={19}/>Home</button><button className={`nav ${view==="search"?"active":""}`} onClick={()=>setView("search")}><Search size={19}/>Search</button><button className={`nav ${view==="library"?"active":""}`} onClick={()=>setView("library")}><Library size={19}/>Library</button></nav>
 <footer className="player"><div className="now">{current?<><img className="cover" src={current.thumbnail||"/icon.svg"} alt=""/><div className="track-info"><div className="track-title" style={{margin:0}}>{current.title}</div><div className="track-sub">{current.artist}</div></div><button className="icon-btn" onClick={()=>toggleLike(current)}><Heart size={18} fill={isLiked(current)?"#1ed760":"none"}/></button></>:<><div className="cover" style={{display:"grid",placeItems:"center"}}><Music2/></div><div className="track-info"><b>Nothing playing</b><div className="track-sub">Choose a song to start</div></div></>}</div>
 <div className="controls"><div className="control-buttons"><button className="icon-btn" title="Shuffle"><Shuffle size={17}/></button><button className="icon-btn" onClick={previous}><SkipBack size={20} fill="currentColor"/></button><button className="play-btn" onClick={toggle}>{playing?<Pause size={19} fill="currentColor"/>:<Play size={19} fill="currentColor"/>}</button><button className="icon-btn" onClick={next}><SkipForward size={20} fill="currentColor"/></button><button className="icon-btn" onClick={()=>setShowQueue(!showQueue)} title="Queue"><ListMusic size={18}/></button></div><div className="progress"><span>{fmt(time)}</span><input type="range" min="0" max={duration||100} value={Math.min(time,duration||100)} onChange={e=>{const n=Number(e.target.value);setTime(n);player.current?.seekTo(n,true);}}/><span>{fmt(duration)}</span></div></div>
 <div className="volume"><Volume2 size={18}/><input type="range" min="0" max="100" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></div><div className="youtube-frame" ref={host}/></footer>
 {showQueue&&<div style={{position:"fixed",right:18,bottom:105,width:300,maxHeight:"55vh",overflow:"auto",zIndex:30,background:"#1a211a",border:"1px solid #3a443a",borderRadius:12,padding:15}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}><b>Next in queue</b><button className="icon-btn" onClick={()=>setShowQueue(false)}><X size={18}/></button></div>{queue.length?queue.map(t=><TrackRow key={t.id} track={t}/>):<p className="muted">Queue is empty.</p>}</div>}
 </>;
}
function fmt(n:number){if(!Number.isFinite(n))return "0:00";return `${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,"0")}`;}