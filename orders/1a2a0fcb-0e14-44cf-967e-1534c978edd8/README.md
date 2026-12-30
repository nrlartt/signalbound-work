# Dronewell Bagpipe Tuning Companion

A small offline one-page helper for a bagpiper preparing to practise. No wallet or network connection is required.

## Files

- `index.html` - the single page.
- `css/dronewell.css` - tartan-inspired styling.
- `app.js` - all behaviour, wrapped in an IIFE and exposed as `window.DronewellApp`.

## How to open

Open `index.html` directly in a modern browser, or serve the folder with any static file server. No build step is needed.

## Controls

- **Drone tuning**: set bass drone pitch from 440 to 480 Hz (default 466 Hz), then click **Start bass drone** or **Start tenor drones**. Use **Stop all tones** to stop everything; tones also stop automatically after 60 seconds. Adjust **Volume** and the Bass / Tenor left / Tenor right toggles. The inline SVG bagpipe highlights sounding drones.
- **Practice log**: enter a tune name (2-50 characters), minutes played (1-180), and comfort rating (1-5), then submit. Edit or delete saved sessions. Filter by tune name; the total minutes for the current week is shown.
- **Status**: shows loading, success, and error messages. **Retry loading sessions** reloads stored data.

## Data storage

Practice sessions are saved in browser `localStorage` under the key `dronewell.sessions`. If `localStorage` is blocked, the app keeps working in memory for the current page session.

## Browser notes

Reference tones use the Web Audio API. If it is unavailable, tone controls report an error instead of failing silently. Layout, paint, scrolling, and animation frames are not verified by the automated profile.
