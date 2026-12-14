# LostProperty - Deployment Release

## Contract to deploy

**Contract:** `LostProperty`
**Source:** `src/LostProperty.sol`
**Network:** Ethereum Sepolia (chain ID 11155111)

## Deployment order

1. Deploy the `LostProperty` contract on Ethereum Sepolia.
2. Constructor arguments: none (`constructorArguments: []`).
3. The deployer wallet becomes the contract `office` (the office role).
4. Run the deployment with the customer's own wallet.

## Constructor arguments

The compiled constructor accepts no inputs. Use `constructorArguments: []`.

## Command to run

The customer signs and sends the creation transaction with their own wallet against an Ethereum Sepolia RPC endpoint. No private key, mnemonic, or credential is included in this package.

Example (Foundry):

```bash
forge script script/Deploy.s.sol --rpc-url <SEPOLIA_RPC> --broadcast
```

Replace `<SEPOLIA_RPC>` with the customer's own Sepolia RPC URL.

## What to check once the contract is live

- The creation transaction is mined on Ethereum Sepolia.
- The contract address matches the deployed `LostProperty` bytecode.
- `office()` returns the deployer wallet address.
- `waitingCount()` returns `0`.
- `itemOf(1)` reverts (no items exist yet).
- A parent can call `report("description", kind)` and receive an id starting at 1.
- `claim(id)` by the reporting parent transitions the item to claimed.
- `handOver(id)` by the office transitions the item to handed over.
- `handOver(id)` by a non-office reverts with `NotOffice`.

## What the contract is for

A primary school lost-property log on Ethereum Sepolia. Parents can report found jumpers, water bottles, lunchboxes, and other items. A parent can claim a found item as theirs. The school office marks claimed items as handed over. States: waiting (0), claimed (1), handed over (2).