# Vesper — Dynamic Music Player & Widget Studio

Ad-free, installable (PWA) music player with dynamic album-reactive themes, frosted glass controls, a 5-band Web Audio equalizer, live spectrum visualizer, synced lyrics, and customizable desktop widgets.

## Features

- **Full-Length Music Search & Discovery**: Combines global catalog search, JioSaavn 320kbps streams, and Audius independent releases starting from `0:00` with original track durations.
- **Local Audio Import**: Load `.mp3`, `.wav`, `.flac`, `.ogg`, or `.m4a` files directly from your computer.
- **Customizable Themes & Glass Controls**: Switch atmospheric backdrops, toggle dynamic album-art wallpapers, and tune backdrop blur, opacity, and accent colors.
- **Modular & Floating Widgets**: Add, remove, reorder, or pop out a draggable Desktop Mini Widget alongside a Live Spectrum Visualizer, Synced Lyrics, 5-Band Equalizer, Clock & Focus Timer, and Queue.
- **Desktop Installable (PWA)**: Install straight onto Windows, macOS, or mobile as a standalone desktop window.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Publish to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Vesper music player"
git branch -M main
git remote add origin https://github.com/<your-username>/vesper-music-player.git
git push -u origin main
```

## Deploy for Free (Render / Railway / Koyeb)

Because Vesper includes an Express backend (`server.ts`) for music search, lyrics, and audio stream proxying, deploy it to a free Node.js host (GitHub Pages only serves static HTML/JS):

### Option 1: Render (Free Tier, Blueprint Included)
1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
3. Connect your GitHub repository (Render detects `render.yaml` automatically).
   - **Build Command**: `npm install --include=dev --legacy-peer-deps && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variable**: `NODE_ENV=production`
4. Click **Deploy Web Service**.

### Option 2: Railway / Koyeb
1. Connect your GitHub repo.
2. Build command: `npm install --include=dev --legacy-peer-deps && npm run build`
3. Start command: `NODE_ENV=production npm start`
4. Set `NODE_ENV=production` (and ensure Node 22+ is active).
