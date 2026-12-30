# Reedbank Harmonica Reed Bench

An offline, single-page harmonica tool. No wallet, account, or network connection is required.

## Files

- `index.html` - page structure and controls
- `css/reedbank.css` - project styling
- `app.js` - harmonica key selection, note playback, and reed care log logic

## How to open

Open `index.html` directly in a modern browser. You can also serve the folder with any static file server, then open the served `index.html` URL.

## Controls

- Choose a harmonica key from C, D, E, F, G, A, or B-flat.
- View all ten holes and their Richter-layout blow and draw notes.
- Click a hole in the SVG or use its Play blow / Play draw buttons to hear the note.
- Notes stop automatically after 2 seconds.
- Save a care entry with a harmonica name (2-40 characters), hole number (1-10), reed type (blow or draw), and action (cleaned, adjusted, or replaced).
- Filter the care log by harmonica name and clear the filter.
- Delete individual care entries.
- View entry counts for each hole.

## Storage

Care entries are stored under the localStorage key `reedbank.care`. If localStorage is unavailable, entries are kept in memory for the current session only.
