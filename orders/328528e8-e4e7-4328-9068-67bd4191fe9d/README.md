# Seedlot Seed-Bank Packet & Germination Desk

Offline static website for a community seed bank. No crypto, wallets, games, or remote calls are used.

## Files

- `index.html` - bank overview
- `packets.html` - seed packet cards, crop filter, search, and status updates
- `tests.html` - germination test recording and results
- `loans.html` - grower loans, returns, overdue badges, and crop chart
- `css/seedlot.css` - all visual styles and focus outlines
- `js/seed-data.js` - bundled sample packets, tests, and loans
- `app.js` - offline application logic and browser storage handling
- `README.md` - this documentation

## Run locally

```sh
python3 -m http.server
```

Then open the printed local URL in a browser.

## Storage keys

- `seedlot.packets`
- `seedlot.tests`
- `seedlot.loans`
