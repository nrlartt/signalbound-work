# Brasswell Periscope Makers Guild

A static five-page site for cataloguing tabletop periscopes, recording mirror alignment sessions, and supporting a members area.

## Files

- `index.html` - guild introduction and periscope cross-section
- `scopes.html` - periscope catalog, search, filtering, additions, image-offset calculator
- `alignment.html` - alignment session recording, status, history chart, deletion
- `members.html` - EIP-6963/wallet connection, Sepolia reads, signing, WETH wrapping
- `workshop.html` - printable build checklist and guild record export
- `css/brasswell.css` - shared styles and responsive layout
- `js/guild.js` - shared `window.BrassData`
- `app.js` - shared storage, checklist, and export helpers; publishes `window.Brasswell`
- `js/scopes.js` - scope catalog behavior
- `js/alignment.js` - alignment session behavior
- `js/members.js` - wallet and Sepolia behavior

## Serving

Serve the directory with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. No build step, package installation, or external assets are required.

## Storage

When browser storage is available, the site uses these exact keys:

- `brasswell.scopes`
- `brasswell.alignments`
- `brasswell.workshopChecklist`

Storage failures are handled gracefully and reported through the page status regions.

## Wallet actions

Wallet features are available only on `members.html` and use Sepolia (`0xaa36a7`). Public reads use `https://ethereum-sepolia-rpc.publicnode.com` with an eight-second timeout and retry.

1. Sign an off-chain workshop promise with `personal_sign` using hex-encoded UTF-8 and the connected account address. The signed message is `I will handle every mirror with clean gloves — <address> — <date>`.
2. Wrap Sepolia ETH into WETH by sending the entered amount as transaction value to `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` with `deposit()` selector `0xd0e30db0`, then poll for a receipt and read the WETH balance with `balanceOf` selector `0x70a08231`.
