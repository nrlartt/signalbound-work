# NRL Art — Museum-Grade Portfolio & Exhibition Website

A static, multi-page portfolio and exhibition site for 3D digital artist NRL Art. Built with plain HTML, CSS and JavaScript. No frameworks, no bundlers, no external dependencies.

## Files

| File | Purpose |
|------|---------|
| `index.html` | Home page — hero, featured works, current release, series cards, exhibitions teaser |
| `gallery.html` | Gallery — 12+ works across 4 series with filtering, search and sorting |
| `artwork.html` | Artwork detail — viewer, render modes, provenance, traits, metadata JSON, navigation |
| `mint.html` | Mint — wallet connect, collection picker, quantity, ETH total, call preview, transaction flow |
| `deploy.html` | Collection Deploy Studio — ERC-721 launch form, validation, bytecode template, deployment |
| `exhibitions.html` | Exhibitions & Provenance — timeline, provenance explainer, record lookup |
| `about.html` | About — biography, philosophy, collector FAQ, contact and social links |
| `styles.css` | Shared visual system (editorial museum aesthetic) |
| `app.js` | Shared script — boots page by `data-page`, wallet, ABI, rendering, storage |
| `ui.test.js` | Executable UI tests using `loadPage` from `signalbound-browser.js` |

## Serving Locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## localStorage Keys

| Key | Description |
|-----|-------------|
| `nrlart.collections` | JSON array of deployed collections. Each entry: `{ name, symbol, maxSupply, price, baseURI, royaltyBps, chainId, contractAddress, txHash }` |

Collections launched in Deploy Studio are saved under this key and automatically appear in Gallery, Mint collection picker, and Home highlights.

## Mint Call Format

- **Function:** `mint(uint256 quantity)`
- **Selector:** `0xa0712d68`
- **Encoded calldata:** `0xa0712d68` + 32-byte big-endian quantity (64 hex chars)
- **Value:** `price * quantity` in wei (ETH amount)
- **Transaction:** `eth_sendTransaction` with `to` = collection contract address, `data` = calldata, `value` = total in wei

Example for quantity 3 at 0.08 ETH:
```
data: 0xa0712d680000000000000000000000000000000000000000000000000000000000000003
value: 0.24 ETH (240000000000000000 wei)
```

## Deployment Call Format

- **Transaction:** `eth_sendTransaction` with **no** `to` field (contract creation)
- **Data:** creation bytecode + ABI-encoded constructor arguments
- **Constructor args (in order):** `string name, string symbol, uint256 maxSupply, uint256 price (wei), string baseURI, uint256 royaltyBps`
- **ABI encoding:** Each string is encoded as offset pointer + length + padded UTF-8 bytes. Each uint256 is a 32-byte big-endian word.
- **Receipt:** Poll `eth_getTransactionReceipt` via chained `setTimeout`. Read `contractAddress` from the receipt.

## Networks

| Network | Chain ID |
|---------|----------|
| Ethereum Mainnet | `0x1` |
| Sepolia Testnet | `0xaa36a7` |

## Wallet Integration

All wallet access uses `window.ethereum` EIP-1193 methods only: `eth_requestAccounts`, `eth_chainId`, `wallet_switchEthereumChain`, `wallet_addEthereumChain`, `eth_sendTransaction`, `eth_getTransactionReceipt`. Listens to `accountsChanged` and `chainChanged` events.

## ABI Helpers

Pure-JavaScript ABI encoding/decoding available on `NRLArt.abi`:
- `word(value)` — 32-byte hex word from BigInt
- `hexToBigInt(hex)` — parse hex to BigInt
- `encodeUint256(value)` — encode uint256
- `decodeUint256(hex)` — decode uint256
- `encodeString(value)` — ABI-encode a dynamic string
- `decodeString(hex)` — ABI-decode a dynamic string

## Notes

- The site works fully without a wallet (preview mode).
- No external scripts, styles, fonts, or images are loaded.
- All artwork previews are procedural SVG/Canvas generated deterministically from artwork IDs.
- Chain reads use JSON-RPC POST to `https://ethereum-sepolia-rpc.publicnode.com` (Sepolia) or `https://ethereum-rpc.publicnode.com` (Mainnet).
