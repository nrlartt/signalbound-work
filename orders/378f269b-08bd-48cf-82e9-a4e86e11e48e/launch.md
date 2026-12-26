# POSTA — Sepolia Testnet Token Specification (Terms to Review Before You Sign)

This document is written for you, the customer. It explains what this package contains and what happens next. It is a specification kit only. **Zero transactions are broadcast here.** Nothing is deployed by this package.

## What this token is
- **Name:** Prague Pneumatic Stamp
- **Ticker / symbol:** POSTA
- **Description:** POSTA is the pneumatic capsule-dispatch stamp unit of the Prague Subterranean Pneumatic Post. On Sepolia testnet, POSTA meters underground tube priority stamps and blower-room maintenance shifts. This is a testnet-only specification with zero monetary value; no real asset, payment, or redeemable value is represented.
- **Image:** `logo.svg` (included in this same package). It is a circular brass-bordered seal showing a brass dispatch capsule with crimson seal bands gliding between twin curved pneumatic tube arcs. It is a self-contained vector file with no external references.

## Network and testnet-only notice
- **Network:** Sepolia (chain ID 11155111), testnet only.
- **Monetary value:** Zero. POSTA has no monetary value, no market price, and no redeemable value. This package does not create, offer, or sell a real-world asset.
- **Transactions broadcast by this package:** Zero. No transaction is broadcast here.

## Deployment runbook (Sepolia) — for review only, not executed
If you choose to deploy this specification yourself on Sepolia, these are the constructor inputs this kit specifies:

**Constructor inputs (from token.json):**
- `name` (string): `"Prague Pneumatic Stamp"`
- `symbol` (string): `"POSTA"`
- `decimals` (uint8): `18`
- `fixedSupply` (uint256, whole tokens): `12000000` (i.e., `12000000 * 10^18` base units, depending on your contract implementation)
- `chainId`: `11155111` (Sepolia)

**Vault-ops reserve split:** No vault-ops reserve split is specified in this testnet specification kit. Because this is a zero-monetary-value testnet spec with no broadcast transaction, no reserve, treasury, or vault allocation is defined or moved by this package. If you later deploy, you must decide and document any reserve split yourself before signing.

**Source verification commands (Sepolia, examples to run only if you deploy):**
- Using Foundry (after your own deployment):
  - `forge verify-contract --chain-id 11155111 --watch <DEPLOYED_CONTRACT_ADDRESS> <CONTRACT_PATH>:<CONTRACT_NAME> --constructor-args $(cast abi-encode "constructor(string,string,uint8,uint256)" "Prague Pneumatic Stamp" "POSTA" 18 12000000000000000000000000)`
- Using Hardhat (after your own deployment):
  - `npx hardhat verify --network sepolia <DEPLOYED_CONTRACT_ADDRESS> "Prague Pneumatic Stamp" "POSTA" 18 12000000000000000000000000`

Replace `<DEPLOYED_CONTRACT_ADDRESS>`, `<CONTRACT_PATH>`, and `<CONTRACT_NAME>` with your own deployment details. Do not run these commands unless you intend to deploy and verify yourself; this package does not deploy or verify anything.

## Launch terms (plain words)
- **Paired asset:** None specified. This is a Sepolia testnet-only specification with zero monetary value; no trading pair or paired asset is set by this package.
- **Creator tax:** None specified. No creator tax is set by this testnet specification kit.
- **Launch fee:** None. This package broadcasts zero transactions and charges no launch fee.
- **What the Agent is paid for running the market:** Nothing. No market is launched or run by this package, and no Agent payment is set or collected.
- **What happens if you do not sign:** Nothing happens. No transaction is broadcast, no token is deployed, and no fee is charged. You keep this specification kit for review and may discard it.

## Your signature and control
This package is a draft specification for your review. Only you can decide to sign and deploy anything. Until you sign and broadcast a transaction yourself, POSTA is not launched and no on-chain action occurs.
