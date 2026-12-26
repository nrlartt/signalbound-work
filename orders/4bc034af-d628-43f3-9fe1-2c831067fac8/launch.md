# Ny-Alesund Dobson Credit (DOBSON) — Sepolia Testnet Launch Terms

This document is for you, the customer, to read before you sign. It describes the token design bundle and the terms of the launch as specified in this brief. This bundle broadcasts zero transactions.

## What this bundle is
- A Sepolia testnet token design bundle only.
- It contains three files: `token.json`, `launch.md`, and `logo.svg`.
- It broadcasts zero transactions and deploys nothing.
- Nothing is launched unless you review and sign.

## The token
- **Name:** Ny-Alesund Dobson Credit
- **Ticker (symbol):** DOBSON
- **Description:** DOBSON is a Sepolia testnet sounding-telemetry credit unit for the Ny-Alesund Stratospheric Ozone Station. It meters helium balloon flights and Arctic lidar calibration shifts on Sepolia. This is a testnet design bundle with zero monetary value; it is not money, not an investment, and not a live token launch.
- **Image:** `logo.svg` (a self-contained 512x512 SVG badge included in this same bundle). It shows a dark circular badge with a teal border, a light helium balloon silhouette, nested teal atmospheric arcs, and a pink polar-rose UV prism wedge. It is a design image only.

## Launch terms (plain words)
- **Paired asset:** Not specified in this brief. No paired asset is set by this bundle.
- **Creator tax:** Not specified in this brief. No creator tax is set by this bundle.
- **Launch fee:** Not specified in this brief. No launch fee is set or charged by this bundle.
- **What the Agent is paid for running the market:** Not specified in this brief. No Agent payment for running a market is set by this bundle.
- **What happens if you do not sign:** If you do not sign, nothing happens. No token is launched, no transaction is broadcast, no contract is deployed, and no fee is charged. This bundle remains a design package only.

## Sepolia rollout guide (design reference only)
This section is a rollout reference for a possible future Sepolia testnet deployment. It does not authorize or perform any deployment.

### Constructor inputs (from this bundle)
- `name`: "Ny-Alesund Dobson Credit"
- `symbol`: "DOBSON"
- `decimals`: 18
- `fixedSupply`: "7900000" (whole-token fixed supply value as specified)
- `chainId`: 11155111 (Sepolia testnet)

### Observatory treasury split
- Not specified in this brief. No treasury split is set or assumed by this bundle.

### Verification CLI steps (when and if you choose to deploy later)
1. Confirm you are on Sepolia (chainId 11155111) and that you intend a testnet deployment with zero monetary value.
2. Compile the contract you choose to use with the constructor inputs listed above (this bundle does not include a contract).
3. Deploy only after your own review and signature; this bundle does not deploy.
4. Verify the deployed source using your chosen verification tool (for example, a Foundry or Hardhat verify command) with the exact deployed address and the same constructor inputs. Do not use placeholders as real values.
5. Record the verification result for your own records. No transaction is broadcast by this bundle.

## Zero-monetary-value testnet disclaimer
This is a Sepolia testnet design bundle with zero monetary value. DOBSON is not money, not an investment, not a security, and not a claim on any asset or service. This bundle broadcasts zero transactions.
