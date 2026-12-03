# Wave Music

Wave Music is a personal, installable music web app. It uses YouTube Data API v3 for search and the official YouTube IFrame Player API for playback. Likes, playlists, and recently played tracks are stored locally in the browser.

## Requirements

- Node.js 20.9 or newer
- A Google Cloud API key with YouTube Data API v3 enabled

## Setup

1. Install packages:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root:

   ```env
   YOUTUBE_API_KEY=your_google_cloud_api_key
   ```

3. Start development:

   ```bash
   npm run dev
   ```

4. Open http://localhost:3000.

## Production

```bash
npm run build
npm run start
```

## Features

- YouTube music search and official embedded playback
- Home, Search, Library, liked tracks, playlists, and recently played
- Queue, shuffle, repeat, volume, seek, previous and next controls
- Responsive desktop and mobile layouts
- Installable PWA shell with basic offline app-shell fallback
- Local browser storage; no account required

## Important notes

- Search and YouTube playback require an internet connection.
- Offline mode only provides the cached app shell; it does not download or cache music.
- Some YouTube videos may disallow embedding or be unavailable in certain regions/accounts.
- Playback is provided by YouTube's official embedded player. This app does not extract or download audio.
- Restrict your Google API key to YouTube Data API v3 and configure appropriate application restrictions in Google Cloud Console.
- Do not commit `.env.local` or share your API key.
