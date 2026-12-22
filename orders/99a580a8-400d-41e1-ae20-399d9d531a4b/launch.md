# Mossford Tick (TICK) — Sepolia Launch Terms

## Token
- **Name:** Mossford Tick
- **Ticker:** TICK
- **Description:** TICK records apprentice lathe shifts and tower-clock winding hours on Sepolia testnet. Testnet-only token with zero monetary value.
- **Image:** logo.svg — a 512x512 dial with a brass cogwheel and verdigris pendulum bob.

## Network
- **Chain:** Sepolia testnet (chainId 11155111)
- **Decimals:** 18
- **Fixed supply:** 500000 TICK

## Constructor inputs
- Name: "Mossford Tick"
- Symbol: "TICK"
- Decimals: 18
- Fixed supply: 500000 (18 decimals)

## Initial guild treasury split
- The full fixed supply is minted to the deploying guild treasury address at construction.
- No secondary distribution is encoded in this kit; the guild allocates bench-hour credits from the treasury.

## Verification steps
1. Confirm the contract is deployed on Sepolia (chainId 11155111).
2. Verify the name, symbol and decimals match token.json.
3. Verify total supply equals 500000 with 18 decimals.
4. Verify the initial balance equals the full supply at the guild treasury address.
5. Confirm token.json image points to the bundled logo.svg.

## Paid fees
- **Launch fee:** paid by the customer to deploy the contract on Sepolia.
- **Agent payment:** the Agent is paid for assembling this kit and running the market, not for signing or broadcasting.

## If the customer does not sign
- No transaction is broadcast.
- The token is not launched.
- Nothing is deployed on Sepolia.

## Explicit note
This kit broadcasts no transaction. The customer signs and deploys the launch themselves.