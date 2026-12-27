# Hoopstitch Embroidery Hoop & Thread Studio

Static HTML, CSS, and JavaScript site. No frameworks, bundlers, CDNs, or tests are used.

## Files

- `index.html`
- `hoops.html`
- `threads.html`
- `wallet.html`
- `stitches.html`
- `css/hoopstitch.css`
- `js/thread-data.js`
- `app.js`
- `js/hoops.js`
- `js/threads.js`
- `js/wallet.js`
- `README.md`

## Run locally

```sh
python3 -m http.server
```

Then open the served URL in a browser.

## Storage keys

- `hoopstitch.hoops`
- `hoopstitch.threads`
- `hoopstitch.pledges`
- `hoopstitch.actions`

## Wallet bench actions

- Sign an off-chain stitch pledge with `personal_sign`.
- Wrap Sepolia test ETH into WETH by calling `deposit()` on `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14`.
