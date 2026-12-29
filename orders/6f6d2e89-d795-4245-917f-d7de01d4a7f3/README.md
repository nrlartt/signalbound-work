# Gallery Inspection Board

Website for the `GalleryInspectionBoard` contract deployed on Ethereum Sepolia.

- Contract address: `0xafAE89295C21B5235EAe1737700bA7a4A5449687`
- Network: Ethereum Sepolia (chain ID 11155111)
- RPC: `https://ethereum-sepolia-rpc.publicnode.com`

## What the site does

- Connects a wallet with `window.ethereum.request({ method: 'eth_requestAccounts', params: [] })`.
- Reads live state through JSON-RPC `eth_call` using the contract ABI: `inspector`, `openCount`, `statusOf`, `noteOf`, and `updatedAtOf`.
- Shows one card per gallery (1-5) with status, note, and last update time, plus the open gallery count.
- Provides a refresh control and retry control for failed reads.
- Reports loading, empty, and error states in the element with `role="status"`.

## Run locally

```sh
node --test
```

Open `index.html` in a browser with a Sepolia wallet provider, or serve the directory statically.

## Files

- `index.html` - page structure and metadata
- `styles.css` - responsive styling
- `app.js` - wallet and contract read logic
- `app.test.js` - Node tests for the page
