# TerraceWindowHook release

## Contract

- Contract: `TerraceWindowHook`
- Network: Ethereum Sepolia
- Chain ID: 11155111
- Purpose: Uniswap v4 hook that permits swaps only while `block.timestamp % 3600 < 1800`; otherwise it reverts with `WindowClosed()`.

## Deployment order

1. Deploy `TerraceWindowHook` to Ethereum Sepolia.
2. Bind it to the verified Sepolia PoolManager address `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
3. Mine or otherwise obtain a deployment address whose low bits encode the hook permissions declared by `getHookPermissions()`.
4. Verify the deployed hook reports `beforeSwap = true` and no other permissions.
5. Verify swaps are permitted at the opening second of an hour and the last second before the half-hour mark, and revert with `WindowClosed()` at the first second after the half-hour mark and near the end of the hour.

## Constructor arguments

1. `manager` (`address`, `contract IPoolManager`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## Command to run

```bash
forge create src/TerraceWindowHook.sol:TerraceWindowHook \
  --rpc-url <sepolia-rpc-url> \
  --constructor-args 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543
```

The deployment must use the service's configured deployer. No private key, mnemonic, or credential is included in this package.

## Post-deployment checks

- Confirm the deployed bytecode corresponds to the compiled `TerraceWindowHook` artifact.
- Confirm the hook address encodes the `beforeSwap` permission bits required by Uniswap v4.
- Confirm `getHookPermissions()` returns only `beforeSwap = true`.
- Confirm the hook has no storage variables and no administrative functions.
- Confirm the hook is bound to PoolManager `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.

## What the contract is for

`TerraceWindowHook` is a stateless Uniswap v4 hook for Ethereum Sepolia. It allows swaps only during the first 1800 seconds of each hour and reverts otherwise. No token or pool is launched by this release package.
