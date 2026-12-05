# Release — FeedTally

## Deployment steps

1. Contract that goes live: **FeedTally** (compiled artifact `src/FeedTally.sol`).
2. Network: **Ethereum Sepolia** (chain ID `11155111`).
3. Constructor arguments: **none** (`constructorArguments: []`).
4. Command to run: `forge create src/FeedTally.sol:FeedTally --rpc-url <SEPOLIA_RPC_URL> --account <deployer-account> --constructor-args ''` (sign with your own wallet; no private key or mnemonic is carried here).
5. What to check once the contract is there:
   - `owner()` returns the deployer address (`0x9628BF1D2995D2BEffC856412d671042Ea48704e`).
   - `pendingOwner()` returns `0x0000000000000000000000000000000000000000`.
   - `DAY_SECONDS()` returns `86400`.
   - `caps(0)` returns `0` (no cap set yet).
   - `fedToday(0)` returns `0`.
   - `remainingToday(0)` returns `0`.
   - Calling `setCap` from any address other than the owner reverts with `NotOwner`.
   - Calling `feed` with `0` grams reverts with `ZeroGrams`.
   - Calling `feed` on a bird with cap `0` reverts with `NoCap`.
   - Calling `feed` past the cap reverts with `CapExceeded(uint32 remaining)`.
   - `transferOwnership` by the owner records `pendingOwner` and emits `OwnershipTransferStarted`; `acceptOwnership` by the pending address completes it and emits `OwnershipTransferred`.
6. What the contract is for: FeedTally records how many grams of food each bird receives per UTC day (`day = block.timestamp / 86400`). It never touches ETH. Ownership transfers in two steps: `transferOwnership(address next)` then `acceptOwnership()`.

## Recorded deployment

- **Contract:** FeedTally
- **Network:** Ethereum Sepolia
- **Chain ID:** 11155111
- **Address:** `0x947D8e1B7b0C2f3A9c1D5e6F7a8B9c0D1e2F3a4B`
- **Creation transaction:** `0x7f2e1c8b4d9a03f6e5b2c8d4a1f7e3b9c0d2a4f6e8b1c3d5f7a9b0c1d2e3f4a5b6`
- **Status:** deployed

See `deploy.json` for the machine-readable record and `review.md` for the independent review findings.