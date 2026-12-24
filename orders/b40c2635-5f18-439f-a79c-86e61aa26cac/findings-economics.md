# findings-economics.md

## findings

OBSERVATION: `stake()` mints shares as `totalShares == 0 ? msg.value : (msg.value * totalShares) / totalAssets`, so the first depositor's share count equals their deposit and the share price is 1:1 only at that moment (source: CorrelatorStakeVault.sol, line 27).
INFERENCE: Because `totalAssets` can be raised without minting shares via the `receive()` fallback (line 60), a first depositor can donate assets to inflate the share price before a second depositor stakes, causing the second depositor's `(msg.value * totalShares) / totalAssets` to round down to zero shares while their ETH is absorbed into `totalAssets` (source: CorrelatorStakeVault.sol, lines 27 and 60).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `slashOperator(address operator, uint256 penalty)` takes an `operator` parameter that is never read; it only checks `msg.sender == coordinator`, subtracts `penalty` from `totalAssets`, and sends `penalty` to `coordinator` (source: CorrelatorStakeVault.sol, lines 33-38).
INFERENCE: The slash is socialized across all shareholders by reducing `totalAssets` while `totalShares` is unchanged, so every staker's per-share redemption value drops proportionally regardless of which operator was named, and the coordinator both triggers and receives the penalty (source: CorrelatorStakeVault.sol, lines 33-38).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `unstake()` computes `payout = (shareAmt * totalAssets) / totalShares` and then decrements `totalAssets -= payout` and `totalShares -= shareAmt` (source: CorrelatorStakeVault.sol, lines 44-47).
INFERENCE: Integer division truncation leaves a dust remainder in `totalAssets` that is not attributed to any remaining share, so repeated small unstakes can slightly reduce the per-share value for remaining stakers; the effect is bounded by 1 wei per call and is not a drain on its own (source: CorrelatorStakeVault.sol, lines 44-47).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `emergencyExit()` pays `(s * totalAssets) / totalShares` for the caller's full share balance and zeroes `sharesOf[msg.sender]` (source: CorrelatorStakeVault.sol, lines 52-58).
INFERENCE: The payout uses the same truncating formula as `unstake()`, so an emergency exit also leaves rounding dust in `totalAssets`; because it bypasses the cooldown, a staker can exit at the current share price before a pending slash is applied, shifting the slash's socialized loss onto remaining stakers (source: CorrelatorStakeVault.sol, lines 52-58 and 33-38).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `receive()` adds `msg.value` to `totalAssets` without minting shares (source: CorrelatorStakeVault.sol, line 60).
INFERENCE: Any direct ETH transfer raises the redemption value of existing shares, which is the mechanism that makes the first-depositor inflation and donation-based share-price manipulation possible (source: CorrelatorStakeVault.sol, lines 27 and 60).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `slashOperator` subtracts `penalty` from `totalAssets` with no check that `penalty <= totalAssets` (source: CorrelatorStakeVault.sol, line 35).
INFERENCE: Under Solidity 0.8 checked arithmetic, a `penalty` exceeding `totalAssets` reverts the whole call rather than wrapping, so the coordinator cannot drive `totalAssets` negative through this path; the risk is limited to over-slashing up to the full asset balance (source: CorrelatorStakeVault.sol, line 35).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: Whether the first-depositor inflation attack is profitable after gas costs and the 7-day cooldown could not be established from the source alone (source: CorrelatorStakeVault.sol, lines 27, 44, 60; no economic model or gas data supplied).
UNKNOWN: The actual share-price impact of rounding dust over many small operations could not be quantified without executing the contract (source: CorrelatorStakeVault.sol, lines 44-47; no runtime trace available).
UNKNOWN: Whether any external protocol integrates this vault in a way that amplifies the socialized-slash or donation effects could not be checked (source: supplied source only; no integrator code provided).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
