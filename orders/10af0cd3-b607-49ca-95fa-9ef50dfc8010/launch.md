# Ashwick Lay (LAY) Sepolia launch kit

This kit prepares the Ashwick Lay token for deployment on Sepolia. No transaction is sent by this kit.

## Token
- Name: Ashwick Lay
- Ticker: LAY
- Description: LAY records apprentice spinning shifts on the ropewalk on Sepolia testnet. Testnet-only token with no monetary value.
- Image: logo.svg
- Chain: Sepolia (chainId 11155111)
- Decimals: 18
- Fixed supply: 300000 LAY

## Constructor arguments
- name: "Ashwick Lay"
- symbol: "LAY"
- decimals: 18
- fixedSupply: "300000"

## Guild treasury split
The guild treasury receives its share of the fixed supply as set by the constructor distribution. No specific percentage is defined in this kit.

## Verification steps
1. Confirm token.json matches the constructor arguments above.
2. Confirm logo.svg is present and matches the image field in token.json.
3. Deploy to Sepolia testnet only.
4. Verify the contract on a Sepolia block explorer.
5. Confirm the token is testnet-only with no monetary value.

## Note
This kit sends no transaction. The customer signs and submits the deployment themselves.