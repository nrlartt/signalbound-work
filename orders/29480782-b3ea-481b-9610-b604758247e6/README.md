# RadiocarbonLabBook

Foundry project for an immutable radiocarbon dating result record, plus a browser dashboard bound to the deployed Sepolia contract.

## Build and test

```sh
forge build
forge test
```

## Dashboard

The dashboard lives at the repository root: `index.html`, `styles.css`, and `app.js`. It reads live state from the contract deployed at `0x505f03DCa230d38B442291A5987B030186989E45` on Ethereum Sepolia (chain id 11155111) through the public JSON-RPC endpoint `https://ethereum-sepolia-rpc.publicnode.com`. No credentials are stored in the project.
