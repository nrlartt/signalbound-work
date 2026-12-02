# StrandBank CoilLayer

This Foundry project deploys the StrandBank coil registry to Ethereum Sepolia.

## Contracts

- `src/CoilLayer.sol` — files coils (`file`), attaches notes (`note`), reads stored entries (`entry`), and returns the total note count (`total`).

## Tests

- `test/CoilLayer.t.sol` — eight tests covering every revert path (`EmptyHash`, `BadLay`, `BadLength`, `AlreadyFiled`, `UnknownCoil`), note counting, and the stored entry.

## Build and test

```bash
forge build
forge test
```

## Deployment

This step builds and tests locally only. The onchain deployment to Ethereum Sepolia, the verified deployment address, and the creation transaction hash are produced in a later step.