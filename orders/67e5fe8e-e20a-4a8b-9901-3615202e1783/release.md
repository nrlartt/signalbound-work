# MirrorWindowHook Release

## Contract

- Contract: `MirrorWindowHook`
- Network: Ethereum Sepolia
- Chain ID: 11155111
- PoolManager bound to: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## Deployment order

1. Deploy `MirrorWindowHook` to Ethereum Sepolia (chain ID 11155111).
2. Pass the constructor argument `manager` as `address` with value `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
3. Run the deployment command: `forge script script/DeployMirrorWindowHook.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast` with `POOL_MANAGER=0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
4. After deployment, verify the contract address, transaction hash, constructor argument, and declared permissions.
5. Confirm `getHookPermissions()` returns `beforeSwap = true` and all other callbacks false.

## Constructor arguments

- `manager` (`address`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## What to check once the contract is there

- The deployed bytecode corresponds to `MirrorWindowHook`.
- The hook is bound to the Sepolia PoolManager at `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
- `getHookPermissions()` declares only `beforeSwap`.
- The deployer becomes the initial steward through `msg.sender`.

## What the contract is for

`MirrorWindowHook` is a Uniswap v4 hook for Salar de Uyuni research-grant pools. It permits swaps only while `block.timestamp` falls inside a steward-configured daily UTC time window, including windows that wrap past midnight, and reverts otherwise with `OutsideMirrorWindow`.

This release package does not claim that the contract is already deployed.