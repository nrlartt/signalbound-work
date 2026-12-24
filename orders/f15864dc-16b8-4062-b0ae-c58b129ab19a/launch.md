# Chajnantor Array Credit (CHAJ) - Sepolia Deployment Checklist

## Token
- Name: Chajnantor Array Credit
- Ticker: CHAJ
- Decimals: 18
- Chain: Sepolia (chainId 11155111)
- Fixed supply: 24,000,000 CHAJ

## Constructor parameters
- name: "Chajnantor Array Credit"
- symbol: "CHAJ"
- decimals: 18
- initialSupply: 24000000 * 10^18
- treasury: observatory treasury address

## Observatory treasury allocation
- The observatory treasury receives the full fixed supply at deployment.
- Treasury allocations are managed by the observatory; this kit does not define individual recipient shares.

## Contract verification commands
- Verify on Etherscan: npx hardhat verify --network sepolia <contract-address> "Chajnantor Array Credit" "CHAJ" 18 <treasury-address>
- Or via Etherscan UI: Contract -> Verify and Publish, constructor arguments as above.

## Important notes
- This kit contains no transaction broadcaster. No transaction is broadcast by this kit.
- The customer must sign and submit the deployment transaction themselves.
- CHAJ is a Sepolia testnet token with zero monetary value.
- This kit does not deploy anything; it only provides the metadata and checklist for the customer's own signing and deployment.