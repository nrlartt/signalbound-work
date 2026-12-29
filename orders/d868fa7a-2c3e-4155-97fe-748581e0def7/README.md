# SeedVaultAccessions

Botanical seed accession tracking contract and static Sepolia dashboard.

## Contract

- Solidity 0.8.24
- Deployed on Ethereum Sepolia: `0xD172441b9BCdFD44B16318756422cE7918b14Bae`
- Curator (deployer): `0x9628BF1D2995D2BEffC856412d671042Ea48704e`

## Build and test

```sh
forge build
forge test
```

## Dashboard

Open `index.html` in a browser. It reads live Sepolia state through public JSON-RPC and lists accessions in a sortable table with flagged accessions first by default. Use the Connect Wallet button to request accounts through the injected provider.

## Security

No private keys, mnemonics, or credentials are stored or committed.
