# Steamhollow Hot Spring Visitor Guild

A static, multi-page website for a small community hot spring guild. Visitors can browse and manage bathing pools, record temperature and pH checks, manage membership with a Sepolia wallet, and read bathing etiquette guidance.

## Files

- `index.html` — home page with steaming pool illustration, open-pool count, and latest readings area.
- `pools.html` — six seeded pools, setting filter, add-pool form, and open/closed toggles.
- `checks.html` — temperature and pH check form, validation, flagged readings, SVG line chart, and deletion.
- `membership.html` — EIP-6963 or injected wallet discovery, Sepolia connection, balance reads, pledge signing, and WETH wrapping.
- `guide.html` — searchable etiquette guide and locally saved packing checklist.
- `css/steamhollow.css` — shared responsive styles and visible focus states.
- `js/springs.js` — defines `window.SpringData` with seeded pool records.
- `app.js` — shared `window.Steamhollow` helpers, checklist, guide search, pool export, and home open-pool count.
- `js/pools.js` — pool filtering, adding, toggling, and local persistence.
- `js/checks.js` — check validation, storage, chart rendering, and deletion.
- `js/membership.js` — wallet discovery, Sepolia switching, balance reads, pledge signing, and wrap transaction flow.
- `README.md` — this documentation.

## Running locally

Serve the project directory with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. All scripts are classic browser scripts and no build step is required.

## Storage keys

Browser `localStorage` is used directly with these keys:

- `steamhollow-pools` — saved pool records, including added pools and open/closed state.
- `steamhollow-checks` — saved temperature and pH readings.
- `steamhollow-checklist` — saved packing checklist checkbox state.

If storage is blocked, the site shows an error status and continues with in-memory or seeded data where possible.

## Wallet actions

Wallet actions are available only on `membership.html` and only when a wallet is connected to Sepolia (`0xaa36a7`).

1. Sign the guild pledge using `personal_sign` on the hex UTF-8 message `I will keep the springs clean and quiet — <address> — <date>`. The signature is displayed and can be copied.
2. Wrap Sepolia ETH into WETH at `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` by calling `deposit()` with selector `0xd0e30db0`. Amounts from `0.0001` ETH up to balance minus `0.001` ETH are accepted after review. Transaction receipts are polled with chained `setTimeout`.

Public Sepolia data is read from `https://ethereum-sepolia-rpc.publicnode.com` with an 8-second timeout. If no wallet is present, read-only previews are shown and wallet actions remain disabled.