"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Home, Search, Library, Heart, Play, Pause, SkipBack, SkipForward,
  Shuffle, Repeat, Repeat1, Volume2, Plus, Music2, ListMusic, X,
  Clock3, Disc3, Headphones, Sparkles, Trash2,
  ChevronRight, Radio, Menu, ListPlus
} from "lucide-react";
import type { Track } from "@/types/music";
import { searchYouTube } from "@/lib/youtube";
import { loadStore, saveStore } from "@/lib/storage";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

type View = "home" | "search" | "library" | "playlist";
type Playlist = { id: string; name: string; tracks: Track[] };

const samples: Track[] = [
  { id: "jfKfPfyJRdk", title: "lofi hip hop radio 📚 - beats to relax / study to", artist: "Lofi Girl", channelTitle: "Lofi Girl", thumbnail: "https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg" },
  { id: "DWcJFNfaw9c", title: "Chillhop Radio · jazzy & lofi hip hop beats", artist: "Chillhop Music", channelTitle: "Chillhop Music", thumbnail: "https://i.ytimg.com/vi/DWcJFNfaw9c/hqdefault.jpg" },
  { id: "5qap5aO4i9A", title: "lofi hip hop radio · beats to relax / study to", artist: "Lofi Girl", channelTitle: "Lofi Girl", thumbnail: "https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg" },
];

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
};

export default function WaveApp() {
  const [view, setView] = useState<View>("home");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [volume, setVolume] = useState(70);
  const [liked, setLiked] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [recent, setRecent] = useState<Track[]>([]);
  const [queue, setQueue] = useState<Track[]>([]);
  const [showQueue, setShowQueue] = useState(false);
  const [ready, setReady] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [activePlaylist, setActivePlaylist] = useState<string | null>(null);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<"off" | "all" | "one">("off");
  const [mobileMenu, setMobileMenu] = useState(false);

  const player = useRef<any>(null);
  const host = useRef<HTMLDivElement>(null);
  const queueRef = useRef<Track[]>([]);
  const currentRef = useRef<Track | null>(null);
  const repeatRef = useRef(repeat);
  const shuffleRef = useRef(shuffle);
  const volumeRef = useRef(volume);
  const sourceListRef = useRef<Track[]>(samples);

  queueRef.current = queue;
  currentRef.current = current;
  repeatRef.current = repeat;
  shuffleRef.current = shuffle;
  volumeRef.current = volume;

  useEffect(() => {
    const stored = loadStore();
    setLiked(stored.liked);
    setPlaylists(stored.playlists);
    setRecent(stored.recent);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveStore({ liked, playlists, recent });
  }, [liked, playlists, recent, hydrated]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (window.YT?.Player) {
      setReady(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>("script[data-youtube-api]");
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.dataset.youtubeApi = "true";
      document.head.appendChild(script);
    }
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      setReady(true);
    };
  }, []);

  const advance = useCallback(() => {
    const items = queueRef.current;
    if (items.length) {
      let index = 0;
      if (shuffleRef.current && items.length > 1) index = Math.floor(Math.random() * items.length);
      const nextTrack = items[index];
      const remaining = items.filter((_, i) => i !== index);
      queueRef.current = remaining;
      setQueue(remaining);
      if (nextTrack) {
        setCurrent(nextTrack);
        currentRef.current = nextTrack;
        setRecent((old) => [nextTrack, ...old.filter((track) => track.id !== nextTrack.id)].slice(0, 30));
        try { player.current?.loadVideoById(nextTrack.id); } catch { setPlaying(false); }
      }
      return;
    }
    if (repeatRef.current === "all") {
      const source = sourceListRef.current;
      if (source.length) {
        const currentIndex = source.findIndex((track) => track.id === currentRef.current?.id);
        let nextIndex = (currentIndex + 1 + source.length) % source.length;
        if (shuffleRef.current && source.length > 1) {
          nextIndex = Math.floor(Math.random() * source.length);
          if (source[nextIndex]?.id === currentRef.current?.id) nextIndex = (nextIndex + 1) % source.length;
        }
        const nextTrack = source[nextIndex];
        const remaining = source.filter((track) => track.id !== nextTrack?.id);
        queueRef.current = remaining;
        setQueue(remaining);
        if (nextTrack) {
          setCurrent(nextTrack);
          currentRef.current = nextTrack;
          setRecent((old) => [nextTrack, ...old.filter((track) => track.id !== nextTrack.id)].slice(0, 30));
          try { player.current?.loadVideoById(nextTrack.id); } catch { setPlaying(false); }
        }
      } else {
        setPlaying(false);
      }
    } else {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!ready || !host.current || player.current) return;
    player.current = new window.YT.Player(host.current, {
      height: "1",
      width: "1",
      videoId: "",
      playerVars: { autoplay: 0, controls: 0, playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: (event: any) => {
          event.target.setVolume(volumeRef.current);
          if (currentRef.current) event.target.loadVideoById(currentRef.current.id);
        },
        onStateChange: (event: any) => {
          const states = window.YT.PlayerState;
          setPlaying(event.data === states.PLAYING);
          if (event.data === states.ENDED) {
            if (repeatRef.current === "one" && currentRef.current) {
              player.current?.seekTo(0, true);
              player.current?.playVideo();
            } else {
              advance();
            }
          }
        },
        onError: () => setPlaying(false),
      },
    });
  }, [ready, volume, advance]);

  useEffect(() => {
    try { player.current?.setVolume(volume); } catch { /* player not ready */ }
  }, [volume]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      try {
        if (player.current?.getCurrentTime) {
          setTime(player.current.getCurrentTime() || 0);
          setDuration(player.current.getDuration() || 0);
        }
      } catch { /* ignore transient iframe state */ }
    }, 700);
    return () => window.clearInterval(timer);
  }, []);

  const playTrack = useCallback((track: Track, list?: Track[]) => {
    setCurrent(track);
    currentRef.current = track;
    setPlaying(true);
    setTime(0);
    setRecent((old) => [track, ...old.filter((item) => item.id !== track.id)].slice(0, 30));
    if (list) {
      sourceListRef.current = list;
      const nextTracks = list.filter((item) => item.id !== track.id);
      queueRef.current = nextTracks;
      setQueue(nextTracks);
    }
    try { player.current?.loadVideoById(track.id); } catch { /* player initializes asynchronously */ }
  }, []);

  const togglePlayback = () => {
    if (!current) {
      playTrack(samples[0], samples);
    } else if (playing) {
      player.current?.pauseVideo();
      setPlaying(false);
    } else {
      player.current?.playVideo();
      setPlaying(true);
    }
  };

  const playNext = () => {
    if (time > 3) {
      player.current?.seekTo(0, true);
      return;
    }
    const previousTrack = recent.find((track) => track.id !== current?.id);
    if (previousTrack) playTrack(previousTrack);
  };

  const runSearch = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const term = query.trim();
    if (term.length < 2) return;
    setView("search");
    setLoading(true);
    setError("");
    try {
      setResults(await searchYouTube(term));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pencarian gagal. Coba lagi.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const createPlaylist = () => {
    const name = window.prompt("Beri nama playlist baru:");
    if (!name?.trim()) return;
    const playlist = { id: crypto.randomUUID(), name: name.trim(), tracks: [] as Track[] };
    setPlaylists((items) => [...items, playlist]);
    setActivePlaylist(playlist.id);
    setView("playlist");
  };

  const addToPlaylist = (track: Track, playlistId?: string) => {
    const target = playlistId || (playlists.length === 1 ? playlists[0].id : window.prompt(`Masukkan nama playlist:\n${playlists.map((item) => item.name).join("\n")}`));
    if (!target) {
      if (!playlists.length) createPlaylist();
      return;
    }
    setPlaylists((items) => items.map((item) =>
      item.id === target || item.name.toLowerCase() === target.toLowerCase()
        ? { ...item, tracks: item.tracks.some((song) => song.id === track.id) ? item.tracks : [...item.tracks, track] }
        : item
    ));
  };

  const toggleLike = (track: Track) => {
    setLiked((items) => items.some((item) => item.id === track.id)
      ? items.filter((item) => item.id !== track.id)
      : [track, ...items]);
  };

  const isLiked = (track: Track) => liked.some((item) => item.id === track.id);
  const selectedPlaylist = playlists.find((item) => item.id === activePlaylist) || null;


  const navigate = (nextView: View) => {
    setView(nextView);
    setMobileMenu(false);
  };

  const TrackCard = ({ track, list }: { track: Track; list: Track[] }) => (
    <article className="track-card">
      <div className="card-art">
        <img className="cover" src={track.thumbnail || "/icon.svg"} alt="" loading="lazy" />
        <button className="card-play" aria-label={`Putar ${track.title}`} onClick={() => playTrack(track, list)}>
          <Play size={20} fill="currentColor" />
        </button>
      </div>
      <div className="card-copy">
        <div className="track-title" title={track.title}>{track.title}</div>
        <div className="track-sub">{track.artist}</div>
      </div>
      <div className="card-actions">
        <button className={`icon-btn ${isLiked(track) ? "liked" : ""}`} aria-label="Sukai lagu" onClick={() => toggleLike(track)}>
          <Heart size={17} fill={isLiked(track) ? "currentColor" : "none"} />
        </button>
        <button className="icon-btn" aria-label="Tambahkan ke playlist" onClick={() => addToPlaylist(track)}>
          <ListPlus size={18} />
        </button>
        <button className="icon-btn" aria-label="Putar lagu" onClick={() => playTrack(track, list)}>
          <Play size={17} />
        </button>
      </div>
    </article>
  );

  const TrackRow = ({ track, list }: { track: Track; list: Track[] }) => (
    <div className={`track-row ${current?.id === track.id ? "is-current" : ""}`}>
      <button className="row-art" aria-label={`Putar ${track.title}`} onClick={() => playTrack(track, list)}>
        <img className="cover" src={track.thumbnail || "/icon.svg"} alt="" loading="lazy" />
        <span><Play size={15} fill="currentColor" /></span>
      </button>
      <div className="track-info">
        <div className="track-title">{track.title}</div>
        <div className="track-sub">{track.artist}</div>
      </div>
      <button className={`icon-btn row-like ${isLiked(track) ? "liked" : ""}`} aria-label="Sukai lagu" onClick={() => toggleLike(track)}>
        <Heart size={17} fill={isLiked(track) ? "currentColor" : "none"} />
      </button>
      <button className="icon-btn row-add" aria-label="Tambahkan ke playlist" onClick={() => addToPlaylist(track)}>
        <Plus size={18} />
      </button>
      <button className="icon-btn row-play" aria-label="Putar" onClick={() => playTrack(track, list)}>
        <Play size={17} fill="currentColor" />
      </button>
    </div>
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <button className="brand" onClick={() => navigate("home")} aria-label="Wave Music Home">
          <span className="brand-mark"><Music2 size={22} /></span>
          <span>wave<span className="brand-dot">.</span></span>
        </button>

        <div className="side-group">
          <div className="side-label">MENU</div>
          <button className={`nav ${view === "home" ? "active" : ""}`} onClick={() => navigate("home")}><Home size={19} /> Home</button>
          <button className={`nav ${view === "search" ? "active" : ""}`} onClick={() => navigate("search")}><Search size={19} /> Search</button>
          <button className={`nav ${view === "library" || view === "playlist" ? "active" : ""}`} onClick={() => navigate("library")}><Library size={19} /> Your Library</button>
        </div>

        <div className="side-group collection-group">
          <div className="side-label side-label-row"><span>YOUR COLLECTION</span><button className="tiny-add" onClick={createPlaylist} aria-label="Buat playlist"><Plus size={17} /></button></div>
          <button className="nav" onClick={createPlaylist}><span className="nav-symbol"><Plus size={15} /></span> Create playlist</button>
          <button className="nav" onClick={() => navigate("library")}><span className="nav-symbol liked-symbol"><Heart size={14} fill="currentColor" /></span> Liked Songs</button>
        </div>

        <div className="playlist-links">
          <div className="side-label">PLAYLISTS</div>
          {playlists.map((item) => (
            <button key={item.id} className={`playlist-link ${activePlaylist === item.id && view === "playlist" ? "selected" : ""}`} onClick={() => { setActivePlaylist(item.id); navigate("playlist"); }}>
              <span>{item.name}</span><small>{item.tracks.length}</small>
            </button>
          ))}
          {!playlists.length && <p className="side-empty">Playlist buatanmu akan muncul di sini.</p>}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-note"><Headphones size={17} /><span>Music for your moment.</span></div>
          <span className="version-label">WAVE MUSIC · PERSONAL PLAYER</span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu-btn" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Buka menu"><Menu size={21} /></button>
            <div className="history-buttons"><button aria-label="Kembali" onClick={() => navigate("home")}>‹</button><button aria-label="Beranda" onClick={() => navigate("home")}>›</button></div>
            <form className="searchbox" onSubmit={runSearch}>
              <Search size={19} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari lagu, artis, atau suasana..." aria-label="Cari musik" />
              {query && <button className="clear-search" type="button" onClick={() => setQuery("")} aria-label="Hapus pencarian"><X size={15} /></button>}
            </form>
          </div>
          <div className="topbar-actions">
            <span className="offline-indicator"><span /> PERSONAL LIBRARY</span>
            <button className="create-btn" onClick={createPlaylist}><Plus size={17} /> <span>New playlist</span></button>
          </div>
        </header>

        <div className="content-scroll">
          {view === "home" && (
            <>
              <section className="hero">
                <div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
                <div className="hero-content">
                  <div className="eyebrow"><Sparkles size={14} /> YOUR SOUNDTRACK STARTS HERE</div>
                  <h1>Find your<br /><span>own rhythm.</span></h1>
                  <p>Semua musik yang kamu suka, satu tempat. Cari, putar, dan simpan soundtrack untuk setiap momen.</p>
                  <div className="hero-actions">
                    <button className="hero-play" onClick={() => playTrack(samples[0], samples)}><Play size={17} fill="currentColor" /> Start listening</button>
                    <button className="hero-secondary" onClick={() => navigate("search")}>Explore music <ChevronRight size={16} /></button>
                  </div>
                </div>
                <div className="hero-art"><div className="vinyl"><div className="vinyl-label"><Music2 size={30} /></div></div><div className="hero-art-caption"><span className="pulse-dot" /> NOW IN YOUR WAVE</div></div>
                <div className="hero-index">01 / 04</div>
              </section>

              <section className="section-block">
                <div className="section-heading"><div><span className="section-kicker">A GOOD PLACE TO START</span><h2>Made for your day</h2></div><button className="text-link" onClick={() => navigate("search")}>Discover more <ChevronRight size={15} /></button></div>
                <div className="cards-grid">{samples.map((track) => <TrackCard key={track.id} track={track} list={samples} />)}</div>
              </section>

              <section className="section-block recent-section">
                <div className="section-heading"><div><span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Recently played</h2></div></div>
                {recent.length ? <div className="track-list">{recent.slice(0, 6).map((track) => <TrackRow key={track.id} track={track} list={recent} />)}</div> : <div className="empty-state"><Clock3 size={22} /><div><b>Your listening history starts here</b><p>Lagu yang kamu putar akan muncul di bagian ini.</p></div></div>}
              </section>
            </>
          )}

          {view === "search" && (
            <section className="page-section">
              <div className="page-heading"><span className="section-kicker">FIND YOUR NEXT FAVORITE</span><h1>Search<span>.</span></h1><p>Temukan lagu, artis, dan musik yang cocok dengan suasana hatimu.</p></div>
              {!query.trim() && <div className="search-prompt"><div className="search-prompt-icon"><Radio size={25} /></div><h3>What sounds good?</h3><p>Mulai dengan mengetik judul lagu atau nama artis di kolom pencarian.</p></div>}
              {loading && <div className="loading-state"><span className="loading-spinner" /> Mencari musik di YouTube...</div>}
              {error && <div className="error-state"><b>Pencarian belum berhasil</b><p>{error}</p></div>}
              {!loading && !error && results.length > 0 && <><div className="results-heading"><h2>Search results</h2><span>{results.length} tracks</span></div><div className="track-list search-results">{results.map((track) => <TrackRow key={track.id} track={track} list={results} />)}</div></>}
              {!loading && !error && query.trim().length >= 2 && !results.length && <div className="empty-state"><Search size={22} /><div><b>No results yet</b><p>Coba kata kunci atau nama artis yang berbeda.</p></div></div>}
            </section>
          )}

          {view === "library" && (
            <section className="page-section">
              <div className="page-heading"><span className="section-kicker">ALL THE MUSIC YOU KEEP</span><h1>Your Library<span>.</span></h1><p>Koleksi lagu dan playlist yang kamu simpan di perangkat ini.</p></div>
              <div className="liked-banner">
                <div className="liked-art"><Heart size={34} fill="currentColor" /></div>
                <div><span className="section-kicker">YOUR FAVORITES</span><h2>Liked Songs</h2><p>{liked.length} lagu tersimpan</p></div>
                {liked.length > 0 && <button className="round-play" onClick={() => playTrack(liked[0], liked)} aria-label="Putar lagu favorit"><Play size={20} fill="currentColor" /></button>}
              </div>
              {liked.length ? <div className="track-list library-list">{liked.map((track) => <TrackRow key={track.id} track={track} list={liked} />)}</div> : <div className="empty-state"><Heart size={22} /><div><b>Your favorites live here</b><p>Tekan ikon hati pada lagu untuk menambahkannya ke koleksi.</p></div></div>}
              <div className="section-heading library-heading"><div><span className="section-kicker">MADE BY YOU</span><h2>Your playlists</h2></div><button className="create-btn" onClick={createPlaylist}><Plus size={17} /> New playlist</button></div>
              {playlists.length ? <div className="playlist-grid">{playlists.map((item) => <button key={item.id} className="playlist-card" onClick={() => { setActivePlaylist(item.id); navigate("playlist"); }}><div className="playlist-cover"><ListMusic size={28} /></div><b>{item.name}</b><span>{item.tracks.length} songs</span></button>)}</div> : <div className="empty-state"><Disc3 size={22} /><div><b>Create your first playlist</b><p>Kumpulkan lagu berdasarkan mood, aktivitas, atau momen favoritmu.</p></div><button className="small-outline" onClick={createPlaylist}>Create playlist</button></div>}
            </section>
          )}

          {view === "playlist" && (
            <section className="page-section">
              {selectedPlaylist ? <>
                <div className="playlist-hero"><div className="playlist-hero-art"><ListMusic size={54} /></div><div><span className="section-kicker">YOUR PLAYLIST</span><h1>{selectedPlaylist.name}<span>.</span></h1><p>{selectedPlaylist.tracks.length} songs · Personal collection</p></div></div>
                <div className="playlist-toolbar"><button className="hero-play" disabled={!selectedPlaylist.tracks.length} onClick={() => playTrack(selectedPlaylist.tracks[0], selectedPlaylist.tracks)}><Play size={17} fill="currentColor" /> Play playlist</button><button className="icon-btn danger-btn" aria-label="Hapus playlist" onClick={() => { if (window.confirm(`Hapus playlist "${selectedPlaylist.name}"?`)) { setPlaylists((items) => items.filter((item) => item.id !== selectedPlaylist.id)); setActivePlaylist(null); navigate("library"); } }}><Trash2 size={18} /></button></div>
                {selectedPlaylist.tracks.length ? <div className="track-list">{selectedPlaylist.tracks.map((track) => <TrackRow key={track.id} track={track} list={selectedPlaylist.tracks} />)}</div> : <div className="empty-state"><ListMusic size={22} /><div><b>This playlist is waiting for music</b><p>Tambahkan lagu dari halaman Search untuk mulai mengisinya.</p></div><button className="small-outline" onClick={() => navigate("search")}>Find music</button></div>}
              </> : <div className="empty-state"><ListMusic size={22} /><div><b>Playlist not found</b><p>Pilih playlist dari koleksimu atau buat yang baru.</p></div><button className="small-outline" onClick={() => navigate("library")}>Open library</button></div>}
            </section>
          )}
        </div>
      </main>

      <nav className="mobile-nav">
        <button className={view === "home" ? "active" : ""} onClick={() => navigate("home")}><Home size={19} /><span>Home</span></button>
        <button className={view === "search" ? "active" : ""} onClick={() => navigate("search")}><Search size={19} /><span>Search</span></button>
        <button className={view === "library" || view === "playlist" ? "active" : ""} onClick={() => navigate("library")}><Library size={19} /><span>Library</span></button>
      </nav>

      <footer className="player-bar">
        <div className="now-playing">
          {current ? <img className="now-cover" src={current.thumbnail || "/icon.svg"} alt="" /> : <div className="now-cover placeholder-cover"><Music2 size={21} /></div>}
          <div className="now-copy">{current ? <><b title={current.title}>{current.title}</b><span>{current.artist}</span></> : <><b>Nothing playing</b><span>Choose a track to begin</span></>}</div>
          {current && <button className={`icon-btn now-like ${isLiked(current) ? "liked" : ""}`} onClick={() => toggleLike(current)} aria-label="Sukai lagu"><Heart size={17} fill={isLiked(current) ? "currentColor" : "none"} /></button>}
        </div>

        <div className="player-center">
          <div className="player-controls">
            <button className={`icon-btn subtle-control ${shuffle ? "control-active" : ""}`} onClick={() => setShuffle(!shuffle)} aria-label="Acak lagu"><Shuffle size={17} /></button>
            <button className="icon-btn" onClick={playNext} aria-label="Lagu sebelumnya"><SkipBack size={19} fill="currentColor" /></button>
            <button className="main-play" onClick={togglePlayback} aria-label={playing ? "Jeda" : "Putar"}>{playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}</button>
            <button className="icon-btn" onClick={advance} aria-label="Lagu berikutnya"><SkipForward size={19} fill="currentColor" /></button>
            <button className={`icon-btn subtle-control ${repeat !== "off" ? "control-active" : ""}`} onClick={() => setRepeat((value) => value === "off" ? "all" : value === "all" ? "one" : "off")} aria-label="Mode ulang">{repeat === "one" ? <Repeat1 size={17} /> : <Repeat size={17} />}</button>
          </div>
          <div className="progress-row"><span>{formatTime(time)}</span><input aria-label="Posisi lagu" type="range" min="0" max={duration || 100} value={Math.min(time, duration || 100)} onChange={(event) => { const value = Number(event.target.value); setTime(value); player.current?.seekTo(value, true); }} /><span>{formatTime(duration)}</span></div>
        </div>

        <div className="player-tools">
          <button className={`icon-btn queue-toggle ${showQueue ? "control-active" : ""}`} onClick={() => setShowQueue(!showQueue)} aria-label="Antrean lagu"><ListMusic size={18} /></button>
          <Volume2 size={18} />
          <input aria-label="Volume" type="range" min="0" max="100" value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
        </div>
        <div className="youtube-frame" ref={host} />
      </footer>

      {showQueue && <div className="queue-panel">
        <div className="queue-heading"><div><span className="section-kicker">UP NEXT</span><b>Playing queue</b></div><button className="icon-btn" onClick={() => setShowQueue(false)} aria-label="Tutup antrean"><X size={18} /></button></div>
        {current && <div className="queue-current"><span>NOW PLAYING</span><b>{current.title}</b><small>{current.artist}</small></div>}
        {queue.length ? queue.map((track) => <div className="queue-row" key={track.id}><img src={track.thumbnail || "/icon.svg"} alt="" /><div><b>{track.title}</b><span>{track.artist}</span></div><button className="icon-btn" onClick={() => { const nextQueue = queue.filter((item) => item.id !== track.id); queueRef.current = nextQueue; setQueue(nextQueue); }} aria-label="Hapus dari antrean"><X size={16} /></button></div>) : <p className="queue-empty">No upcoming tracks. Play a playlist to build your queue.</p>}
        <button className="clear-queue" onClick={() => { queueRef.current = []; setQueue([]); }}>Clear queue</button>
      </div>}
    </div>
  );
}
