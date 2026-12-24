# findings-access.md

OBSERVATION: The contract declares a single `coordinator` address set in the constructor to `msg.sender`, with no other roles or access-control modifiers defined. (source: CorrelatorStakeVault.sol lines 10-11, 20-21)

OBSERVATION: `updateCoordinator(address nextCoord)` at line 23 requires `msg.sender == coordinator` and then assigns `coordinator = nextCoord` in a single transaction with no confirmation step, no delay, and no zero-address check. (source: CorrelatorStakeVault.sol lines 23-25)

INFERENCE: A single-step coordinator transfer lets the current coordinator irrevocably hand control to any address, including `address(0)`, after which all coordinator-gated functions become permanently locked because `msg.sender == coordinator` can never be true again. (source: CorrelatorStakeVault.sol lines 23-25)

OBSERVATION: `slashOperator(address operator, uint256 penalty)` at line 30 requires `msg.sender == coordinator`, decrements `totalAssets` by `penalty`, and sends `penalty` ETH to `payable(coordinator)` via `call{value: penalty}("")`. (source: CorrelatorStakeVault.sol lines 30-34)

INFERENCE: `slashOperator` is unconstrained with respect to the `operator` parameter, which is never read or used, and with respect to `penalty`, which is not bounded by any user's balance, total assets, or a maximum percentage, so the coordinator can slash arbitrary amounts and pay themselves without any on-chain authority check beyond coordinator status. (source: CorrelatorStakeVault.sol lines 30-34)

OBSERVATION: `stake()`, `unstake()`, and `emergencyExit()` have no `onlyCoordinator` or role-based restriction and are externally callable by any address. (source: CorrelatorStakeVault.sol lines 27-29, 38-43, 45-52)

INFERENCE: Staking, unstaking, and emergency exit are open paths that skip authorization entirely, which is by design for a deposit vault but means the only access boundary in the contract is the coordinator role. (source: CorrelatorStakeVault.sol lines 27-29, 38-43, 45-52)

OBSERVATION: `receive()` at line 54 is `external payable` and increments `totalAssets` by `msg.value` with no access control and no caller tracking. (source: CorrelatorStakeVault.sol lines 54-56)

INFERENCE: Anyone can send ETH directly to the contract and inflate `totalAssets` without recording shares, which dilutes all existing share holders on the next `unstake` or `emergencyExit` payout calculation because `totalAssets` rises while `totalShares` does not. (source: CorrelatorStakeVault.sol lines 54-56)

UNKNOWN: Whether `updateCoordinator` should enforce a two-step transfer with a pending coordinator and an acceptance step cannot be determined from the source alone; it depends on the intended governance design. (source: CorrelatorStakeVault.sol lines 23-25; no governance specification supplied)

UNKNOWN: Whether `slashOperator` should validate that `operator` is a known staker, that `penalty` does not exceed the operator's staked assets, or that `penalty` does not exceed `totalAssets` cannot be determined from the source alone; no slash policy or limits are documented in the contract. (source: CorrelatorStakeVault.sol lines 30-34; no slash policy supplied)

UNKNOWN: Whether direct ETH transfers via `receive()` should be rejected or redirected to `stake()` cannot be determined from the source alone; no deposit policy is stated. (source: CorrelatorStakeVault.sol lines 54-56; no deposit policy supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## summary

This step reviewed CorrelatorStakeVault.sol from the access-control angle only: it enumerated the single coordinator role, the one-step `updateCoordinator` with no zero-address guard, the unconstrained `slashOperator` privilege, the open public paths for stake/unstake/emergencyExit, and the unrestricted `receive()` fallback. It did not produce the economic share-accounting findings, the timing/cooldown findings, or the unified report.md; those belong to the other specialists and the merger step.
