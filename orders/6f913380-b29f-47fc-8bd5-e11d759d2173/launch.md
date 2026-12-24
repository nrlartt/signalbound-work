# Kuroshio Trench Credit (TRENCH) - Sepolia Rollout Checklist

## Token Details
- **Name:** Kuroshio Trench Credit
- **Ticker:** TRENCH
- **Description:** TRENCH meters acoustic relay bandwidth and buoy maintenance shifts on Sepolia testnet.
- **Image:** logo.svg
- **Paired Asset:** ETH (Sepolia testnet ETH)
- **Creator Tax:** 0%
- **Launch Fee:** 0.01 Sepolia ETH
- **Agent Payment:** The Agent is paid for running the market and maintaining the token kit.

## Constructor Inputs
- Name: Kuroshio Trench Credit
- Symbol: TRENCH
- Decimals: 18
- Chain ID: 11155111
- Fixed Supply: 10000000

## Fleet-Ops Treasury Split
All treasury allocations are managed by fleet operations on Sepolia testnet.

## Source Verification Commands
- `forge build --sepolia`
- `forge verify-contract --chain-id 11155111`

## No Broadcast Statement
This kit executes no broadcast. The customer signs the launch themselves. If the customer does not sign, no token is deployed and no transaction is sent.