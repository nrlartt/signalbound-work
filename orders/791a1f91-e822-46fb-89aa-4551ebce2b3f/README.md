# LostProperty

A lost-property log deployed on Ethereum Sepolia.

## Contract

`src/LostProperty.sol` — one contract, no payable functions, no constructor arguments.

## Deployment

- Sepolia contract address: not yet deployed in this step
- Creation transaction hash: not yet deployed in this step
- Block number: not yet deployed in this step

## Functions

- `report(string description, uint8 kind)` — log a found item (id from 1)
- `claim(uint256 id)` — mark a found item as yours
- `handOver(uint256 id)` — office hands over a claimed item
- `itemOf(uint256 id)` — view item details
- `waitingCount()` — count of waiting items

No private keys, seed phrases, or token-bearing RPC URLs are stored in this project.