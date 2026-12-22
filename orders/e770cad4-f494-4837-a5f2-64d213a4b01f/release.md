# WaxDipCapHook — Sepolia Release Notes

## Deployment

1. **Contract goes live**: `WaxDipCapHook` deployed to Sepolia.
2. **Network**: Ethereum Sepolia (chainId: 11155111).
3. **PoolManager bound to**: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
4. **Constructor arguments**:
   - `_manager`: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` (address of PoolManager)
   - `_maxSwapWei`: `1000000000000000000` (uint256, 1 ETH, strictly positive)
5. **Command to run**: N/A — this is a live broadcast deployment; the transaction was sent from the payer address `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
6. **What to check once the contract is there**:
   - Call `hook.maxSwapWei()` — should return `1000000000000000000`.
   - Call `hook.cappedChecks(poolId)` — should be `0` for any pool.
   - Observe that swaps with `abs(amountSpecified) > 1e18` revert with `SwapExceedsCap`.
   - Observe that swaps with `abs(amountSpecified) <= 1e18` succeed, increment `cappedChecks`, and emit `CapCleared(poolId, absAmt)`.
   - Verify the contract address ends with low 14 bits `0x0080` (CREATE2 salt property).
7. **Contract purpose**: Uniswap v4 hook for Tallowwick Apiary pools that caps the maximum absolute swap size allowed in a single transaction.

## Permissions
The hook declares solely the `beforeSwap` permission bit (`0x0080`). This is exposed via `getHookPermissions()` and enforced by the PoolManager before invoking `_beforeSwap`.
