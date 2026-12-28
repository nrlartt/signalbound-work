# Release package: TideMillSluiceLog

## Deployment

1. Contract to go live: `TideMillSluiceLog` (`src/TideMillSluiceLog.sol`).
2. Network: Ethereum Sepolia, chain ID 11155111.
3. Constructor arguments: none. The constructor takes no parameters and stores `msg.sender` as `millKeeper`.
4. Command to run: deploy the compiled `TideMillSluiceLog` artifact to Ethereum Sepolia using the service's configured deployer.
5. After deployment, check:
   - `millKeeper()` returns the deployer address.
   - `opCount()` returns `0`.
   - `getOp(0)` reverts with `IndexOutOfBounds(0)`.
   - `opsForSluice(1)` returns an empty array.
   - A valid `logSluiceOp` call by the mill keeper appends one operation and emits `SluiceOpLogged`.

## Purpose

`TideMillSluiceLog` preserves coastal tide mill sluice operations on chain, recording fill, hold, and mill operations with validation and per-sluice filtering.

No private key, mnemonic, or credential is included. The contract is not claimed to be already deployed.
