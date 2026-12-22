# COMB Launch Terms

This kit prepares the Tallowwick Comb token (COMB) for deployment on Sepolia testnet (chainId 11155111). It sends no transaction.

## Token
- Name: Tallowwick Comb
- Ticker: COMB
- Decimals: 18
- Fixed supply: 250000
- Description: COMB logs honey-house shifts and beeswax dipping hours on Sepolia testnet. Testnet-only token with zero monetary value.
- Image: logo.svg (512x512 circular medallion with honey hexagons and sage leaf motif)

## Constructor arguments
- name: "Tallowwick Comb"
- symbol: "COMB"
- decimals: 18
- initial supply: 250000 (fixed, no minting)

## Initial guild treasury split
- Yard volunteer credits: full fixed supply allocated per constructor distribution
- Guild treasury receives its share as defined by the constructor at deployment

## Verification steps
- Confirm contract address on Sepolia after deployment
- Verify symbol reads COMB and decimals read 18
- Confirm total supply reads 250000
- Confirm image resolves to logo.svg

## Notice
This kit sends no transaction. The customer signs and deploys the launch themselves. Nothing is deployed by the Agent.