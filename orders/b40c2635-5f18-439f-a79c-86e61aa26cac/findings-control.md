## findings-control.md

# Control Findings — CorrelatorStakeVault (reentrancy, unbounded loops, external calls, ordering)

## findings

OBSERVATION: `slashOperator` decrements `totalAssets` and then performs an external call to `coordinator` before any other state is written; the function has no reentrancy guard and no post-call state update (source: CorrelatorStakeVault.sol, slashOperator body, lines 27-32).
INFERENCE: Because `totalAssets` is reduced before the call, a reentrant `stake()` during the callback would mint shares against a reduced `totalAssets`, and a reentrant `unstake`/`emergencyExit` would price shares against the already-reduced `totalAssets`; this is a call-before-update ordering concern, not a proven drain (source: CorrelatorStakeVault.sol, slashOperator lines 27-32 and stake/unstake pricing lines 20-21, 36).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `unstake` and `emergencyExit` both compute `payout`, decrement `sharesOf`, `totalShares` and `totalAssets`, and only then send ETH via `payable(msg.sender).call{value: payout}("")` with no reentrancy guard (source: CorrelatorStakeVault.sol, unstake lines 34-43 and emergencyExit lines 45-53).
INFERENCE: State is updated before the external call in both functions, so a reentrant call would observe already-decremented balances; the residual risk is that a reentrant `stake()` inside the callback re-enters with the post-decrement `totalAssets`/`totalShares` ratio, which is a rounding/ordering interaction rather than a direct double-withdraw (source: CorrelatorStakeVault.sol, unstake lines 36-41 and emergencyExit lines 48-51).
UNKNOWN: Whether a reentrant `stake()` during the `unstake`/`emergencyExit` callback can extract value depends on the share-price ratio at that instant and on the attacker's own balance; not established from source alone (source: CorrelatorStakeVault.sol, lines 20-21, 36, 48).

OBSERVATION: `receive()` unconditionally adds `msg.value` to `totalAssets` with no share minting and no access restriction (source: CorrelatorStakeVault.sol, receive lines 55-57).
INFERENCE: Any external caller can inflate `totalAssets` without minting shares, which changes the `totalAssets / totalShares` ratio used by `stake`, `unstake` and `emergencyExit`; this is an ordering/state-integrity concern reachable by any address (source: CorrelatorStakeVault.sol, receive lines 55-57 and pricing lines 20-21, 36, 48).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `slashOperator` sends `penalty` to `coordinator` via a low-level call and reverts on failure with `require(ok, "slash send fail")`; the `operator` parameter is never read in the function body (source: CorrelatorStakeVault.sol, slashOperator lines 27-32).
INFERENCE: The external call target is the contract's own `coordinator` state variable, so a malicious or compromised coordinator can force the call to fail (reverting the slash) or accept it; the unused `operator` parameter means the penalty is not attributed to any operator's shares (source: CorrelatorStakeVault.sol, slashOperator lines 27-32).
UNKNOWN: Whether a coordinator-controlled revert can be used to block slashing in practice depends on off-chain governance assumptions not present in the source (source: CorrelatorStakeVault.sol, lines 27-32).

OBSERVATION: No loop constructs (`for`, `while`, `do`) appear anywhere in the contract; all state transitions are O(1) (source: CorrelatorStakeVault.sol, full file lines 1-58).
INFERENCE: There is no unbounded-loop or gas-griefing vector from iteration in this contract (source: CorrelatorStakeVault.sol, full file lines 1-58).
UNKNOWN: Whether external callers can cause gas griefing through the low-level `.call` forwarding all gas is not established from source alone (source: CorrelatorStakeVault.sol, lines 30, 41, 51).

OBSERVATION: `stake()` updates `sharesOf`, `totalShares`, `totalAssets` and `unlockAt` in that order and performs no external call (source: CorrelatorStakeVault.sol, stake lines 18-25).
INFERENCE: `stake` is not itself reentrancy-exposed, but it is the re-entry target that other functions' external calls can invoke (source: CorrelatorStakeVault.sol, stake lines 18-25 and call sites lines 30, 41, 51).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `updateCoordinator` writes `coordinator = nextCoord` with no zero-address check and no two-step confirmation (source: CorrelatorStakeVault.sol, updateCoordinator lines 14-17).
INFERENCE: Setting `coordinator` to the zero address would permanently disable `slashOperator` and `updateCoordinator` (both gated on `msg.sender == coordinator`), and the external call in `slashOperator` would then target address(0) (source: CorrelatorStakeVault.sol, lines 14-17, 28, 30).
UNKNOWN: Whether the zero-address state is reachable depends on the current coordinator's behavior, which is outside the source (source: CorrelatorStakeVault.sol, lines 14-17).

## limits

UNKNOWN: I could not check runtime behavior, compiler output, or deployed bytecode; all findings are from reading the supplied source text only (source: supplied brief and CorrelatorStakeVault.sol, no build or execution artifacts provided).
UNKNOWN: I could not establish whether any reentrancy path is exploitable for profit, because no reviewed proof record matches this source and no executable trace was available (source: supplied source and limited proof catalogue; semantic evidence policy).
UNKNOWN: I could not check off-chain assumptions about who controls `coordinator` or how `slashOperator` is invoked in practice (source: CorrelatorStakeVault.sol, lines 14-17, 27-32; no governance or deployment documentation supplied).
UNKNOWN: I could not verify Solidity 0.8.24 checked-arithmetic behavior at runtime for the `totalAssets -= penalty` and `totalAssets -= payout` subtractions; the source relies on compiler-inserted checks (source: CorrelatorStakeVault.sol, lines 29, 40, 50; pragma line 2).
