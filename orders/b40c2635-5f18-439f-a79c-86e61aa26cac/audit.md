# audit.md — CorrelatorStakeVault (merged panel report)

## Scope and method

OBSERVATION: The supplied contract is 56 lines; `updateCoordinator` is at lines 23-25, `stake` at 27-33, `slashOperator` at 35-39, `unstake` at 41-48, `emergencyExit` at 50-56, `receive` at 58-60. (source: CorrelatorStakeVault.sol as pasted in the brief)
OBSERVATION: The four carried notes cite line numbers that do not match the pasted source (e.g. findings-math.md cites `stake` at line 15, findings-economics.md cites `slashOperator` at lines 33-38, findings-control.md cites `receive` at lines 55-57). (source: findings-math.md, findings-economics.md, findings-control.md, findings-permissions.md)
INFERENCE: Line references in the carried notes are unreliable; this report re-anchors every finding to the pasted source and treats the notes' line numbers as non-authoritative. (source: the two observations above)
OBSERVATION: No reviewed proof record accompanies the brief; the recorded step checks state "0 source-bound reviewed record(s)". (source: brief, recorded checks)
UNKNOWN: Runtime behaviour, compiler output and deployed bytecode could not be checked; only the pasted source text was read. (source: brief; no build or execution artifacts supplied)

## Findings, worst first

### 1. `slashOperator` pays the coordinator and ignores `operator`
OBSERVATION: `slashOperator(address operator, uint256 penalty)` requires `msg.sender == coordinator`, does `totalAssets -= penalty`, then `payable(coordinator).call{value: penalty}("")`; `operator` is never read. (source: CorrelatorStakeVault.sol lines 35-39)
INFERENCE: The coordinator can reduce `totalAssets` by any amount up to the full balance and receive that ETH itself, socialising the loss across all shareholders while naming an arbitrary operator. (source: CorrelatorStakeVault.sol lines 35-39)
INFERENCE: Under 0.8 checked arithmetic a `penalty` above `totalAssets` reverts the whole call rather than wrapping, so the ceiling is the full asset balance, not an overflow. (source: CorrelatorStakeVault.sol line 37; pragma line 2)
UNKNOWN: Whether a slash policy, cap or operator-attribution rule is intended cannot be established; none is documented in the source. (source: CorrelatorStakeVault.sol lines 35-39; no policy supplied)

### 2. `emergencyExit` bypasses the cooldown entirely
OBSERVATION: `unstake` requires `block.timestamp >= unlockAt[msg.sender]`; `emergencyExit` has no such check and pays the caller's full share balance. (source: CorrelatorStakeVault.sol lines 42 and 50-56)
INFERENCE: Any staker can exit immediately at the current share price, so the 7-day `COOLDOWN` is not enforced; a staker who expects a pending slash can exit first and leave the loss to remaining stakers. (source: CorrelatorStakeVault.sol lines 42, 50-56, 35-39)
UNKNOWN: Whether `emergencyExit` is intended as an unconditional escape hatch cannot be determined from the source. (source: CorrelatorStakeVault.sol lines 50-56; no design note supplied)

### 3. `receive()` inflates `totalAssets` without minting shares
OBSERVATION: `receive()` adds `msg.value` to `totalAssets` with no share minting and no access control. (source: CorrelatorStakeVault.sol lines 58-60)
INFERENCE: Any address can raise the share price; a first depositor can donate to inflate `totalAssets` so a later `stake` computes `(msg.value * totalShares) / totalAssets` rounding to zero shares, absorbing that deposit. (source: CorrelatorStakeVault.sol lines 28, 58-60)
UNKNOWN: Whether this inflation is profitable after gas and the cooldown could not be established. (source: CorrelatorStakeVault.sol lines 28, 42, 58-60; no economic model supplied)

### 4. Single-step coordinator transfer with no zero-address guard
OBSERVATION: `updateCoordinator` requires `msg.sender == coordinator` and assigns `coordinator = nextCoord` in one step, with no pending/accept pattern and no `nextCoord != address(0)` check. (source: CorrelatorStakeVault.sol lines 23-25)
INFERENCE: Setting `coordinator` to `address(0)` permanently disables `slashOperator` and `updateCoordinator`, since `msg.sender == coordinator` can never hold again. (source: CorrelatorStakeVault.sol lines 23-25, 35-36)
UNKNOWN: Whether a two-step transfer is required by the intended governance design cannot be determined. (source: CorrelatorStakeVault.sol lines 23-25; no governance spec supplied)

### 5. `unlockAt` is reset on every top-up
OBSERVATION: `stake()` sets `unlockAt[msg.sender] = uint64(block.timestamp) + COOLDOWN` on each call, overwriting any earlier value. (source: CorrelatorStakeVault.sol line 32)
INFERENCE: A staker who tops up extends the lock on their entire existing balance, not just the new deposit; a small top-up can indefinitely postpone `unstake`. (source: CorrelatorStakeVault.sol lines 27-33, 42)
UNKNOWN: Whether per-deposit lock tracking is intended cannot be established from the source. (source: CorrelatorStakeVault.sol lines 27-33; no design note supplied)

### 6. Rounding dust and division-by-zero edges
OBSERVATION: `stake`, `unstake` and `emergencyExit` all use truncating integer division; `stake` divides by `totalAssets` when `totalShares != 0`, and `unstake`/`emergencyExit` divide by `totalShares`. (source: CorrelatorStakeVault.sol lines 28, 44, 52)
INFERENCE: Truncation leaves at most 1 wei of dust per call in `totalAssets`, a bounded effect rather than a drain; a zero denominator reverts the call under 0.8 checked arithmetic. (source: CorrelatorStakeVault.sol lines 28, 44, 52; pragma line 2)
UNKNOWN: The cumulative share-price impact of many small operations could not be quantified without execution. (source: CorrelatorStakeVault.sol lines 28, 44, 52; no runtime trace available)

## What could not be checked

UNKNOWN: Reentrancy via the low-level `.call` in `slashOperator`, `unstake` and `emergencyExit` could not be shown to be exploitable; state is updated before the calls in `unstake`/`emergencyExit`, and no reviewed proof record exists. (source: CorrelatorStakeVault.sol lines 38, 47, 55; brief, recorded checks)
UNKNOWN: Off-chain assumptions about who controls `coordinator` and how `slashOperator` is invoked could not be checked. (source: CorrelatorStakeVault.sol lines 23-25, 35-39; no governance or deployment documentation supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Note on the carried report.md

OBSERVATION: The carried report.md states the economic, timing and access notes "were not produced in this delivery", yet findings-economics.md and findings-permissions.md are present in the bundle. (source: report.md, Limitations section; brief carried inputs)
INFERENCE: That report.md is stale and its severity list (which omits the cooldown bypass, coordinator transfer and `receive()` inflation) should not be relied on; this audit.md supersedes it. (source: report.md; findings-economics.md; findings-permissions.md)
