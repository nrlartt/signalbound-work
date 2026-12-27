# findings-economics

## findings

OBSERVATION: `redeemBonds` computes payout as `(amt * address(this).balance) / totalBonds`, decreases `bondBalance[msg.sender]` and `totalBonds`, then sends `payout` via `msg.sender.call{value: payout}("")`. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 33-42)
OBSERVATION: `redeemBonds` uses the full contract ETH balance in the payout formula and has no subtraction or check for `pendingFees`. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 7, 37)
OBSERVATION: `pendingFees` is declared as contract state but is never read or written elsewhere in the supplied contract. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 7, 22-48)
INFERENCE: Under the written accounting, any ETH held by the contract is counted in the redemption payout calculation, including any amount that may be intended as `pendingFees`; the resulting user loss or gain is an unverified hypothesis because no intended fee-accounting specification or runtime proof is provided. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 7, 37-41)

OBSERVATION: `mintBonds` computes `balBefore = address(this).balance - msg.value`; it mints `msg.value` when `totalBonds == 0`, otherwise it mints `(msg.value * totalBonds) / balBefore`, then increases `bondBalance[msg.sender]` and `totalBonds`. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 22-28)
OBSERVATION: The supplied contract contains no `receive`/`fallback` function and no accounting path for ETH that arrives outside `mintBonds`, while mint pricing after the first deposit depends on the contract's pre-call ETH balance. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 22-30)
INFERENCE: If the contract's ETH balance differs from the amount implied by prior mints, the code's share-price calculation changes for later minters or redeemers; whether this leads to first-depositor loss is an unverified hypothesis, not a proven exploit. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 24-27, 37)

OBSERVATION: `mintBonds` sets `unlockAt[msg.sender] = uint64(block.timestamp) + lockSeconds` on every deposit and requires `!paused && msg.value > 0`. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 23, 29)
OBSERVATION: `redeemBonds` requires `!paused`, `block.timestamp >= unlockAt[msg.sender]`, and `bondBalance[msg.sender] >= amt`, so only the caller's own recorded bond balance is redeemable and only after the recorded unlock time. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 34-36)
INFERENCE: A user's ability to withdraw their own proportional ETH is gated by pause state and the stored unlock timestamp; a later mint by the same address overwrites `unlockAt[msg.sender]`, which can delay redemption under the written logic. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 23, 29, 34-36)
UNKNOWN: Whether lock overwrite, uint64 timestamp addition, or pause behavior causes realized economic loss in a concrete scenario is not established. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 23, 29, 34-36; no independent PoC for other scenarios)

## limits

UNKNOWN: The intended economic design for `pendingFees` (whether fees should exist, accrue, and be excluded from redemptions) is not specified. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 7, 37; no specification provided)
UNKNOWN: Whether a donation/first-depositor share-pricing outcome is feasible against this exact code path is not established. (source: supplied Solidity source, PeljesacSaltBondPool.sol lines 24-27; supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploit or safety claim is proven by execution evidence. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Actual multi-user ETH flows, donation timing, revert/rollback behavior on failed transfers, and deployment-time balances were not checked. (source: supplied Solidity source only; no runtime, tests, or deployment)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
