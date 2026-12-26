# Cipherwave Numbers-Station Schedule Log

Cipherwave Numbers-Station Schedule Log is a small offline static page for shortwave numbers-station listeners. It shows six fixed practice schedule slots, lets you record reception notes, and includes a practice decoder for five-digit groups. It uses no crypto, wallets, games, or network access.

## How to open

1. Keep `index.html` in a folder on your computer.
2. Open `index.html` in a modern web browser (double-click the file or use your browser's file-open option).
3. No server, build step, install, or internet connection is required.

## What the page includes

- **Schedule board:** Six fixed practice slots (station label, frequency in kHz, UTC weekday/time, and voice or Morse). A slot shows a **Due today** badge when its weekday matches the current UTC day. Frequencies are marked on an inline SVG dial strip from 3000 to 15000 kHz.
- **Reception log:** The **Log reception** form saves a station label (2-30 characters), frequency (3000-30000 kHz), signal strength (1-5), number of five-digit groups heard (1-200), and notes. You can filter entries by station, delete entries, and see the total number of receptions logged.
- **Practice decoder:** Enter five-digit groups and a shift key from 0 to 9. Each digit is shifted backward by the key (wrapping 0-9). The shifted result is read as digit pairs: `01` = A through `26` = Z, and `00` = space. Invalid input shows `Use digits and spaces only.`

## Storage

- Local storage key: `cipherwave.receptions`
- Reception records are saved in your browser's localStorage under this key.
- If localStorage is unavailable, the page still renders and the decoder/form controls work, but saved receptions will not persist after a refresh.

## Notes

- The schedule is a fixed practice/reference list, not live broadcast data.
- All functionality runs locally in the page.
