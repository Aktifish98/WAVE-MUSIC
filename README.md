# Wave Music

PWA musik bergaya Spotify dengan pencarian metadata YouTube dan playback melalui YouTube IFrame Player API. Tidak ada akun; playlist, favorit, dan riwayat disimpan di browser.

## 1. Install
```bash
npm install
```

## 2. YouTube API key
Buat project di Google Cloud Console, aktifkan **YouTube Data API v3**, buat API key, lalu buat file `.env.local`:
```env
YOUTUBE_API_KEY=masukkan_api_key_di_sini
```
Batasi API key untuk YouTube Data API v3 dan jangan pernah menaruh key di kode client atau mengunggah `.env.local` ke GitHub. Tanpa API key, UI dan contoh lagu tetap bisa dibuka, tetapi pencarian tidak aktif.

## 3. Run
```bash
npm run dev
```
Buka http://localhost:3000

## 4. Production
```bash
npm run build
npm start
```

## Catatan
- Pemutaran dilakukan oleh YouTube IFrame Player resmi. Konten tertentu mungkin tidak dapat diputar karena pembatasan pemilik video, wilayah, usia, atau embedding.
- Browser dapat membatasi autoplay; pengguna mungkin perlu menekan tombol Play.
- Service worker menyimpan shell dasar untuk fallback offline. Pencarian YouTube dan streaming tetap membutuhkan internet.
- Data playlist disimpan lokal pada browser/perangkat yang digunakan dan tidak tersinkron antarperangkat.
- Hormati YouTube API Services Terms, branding, dan ketentuan pemutaran.
