# Mewsline Falconry Weight & Flight Log

This is a static, offline website. No server, build step, or network connection is required.

## Open the page

1. Open `index.html` in a modern web browser.
2. Use the weight check, food portion estimate, and flight log directly in the page.

## Storage

Flight records are saved in browser localStorage under the key `mewsline.flights`. If localStorage is unavailable or blocked, the page still works, but saved flights are not retained after reload.

## Files

- `index.html` - page structure and controls
- `css/mewsline.css` - styles and responsive layout
- `app.js` - weight checks, food estimates, and flight log behavior
