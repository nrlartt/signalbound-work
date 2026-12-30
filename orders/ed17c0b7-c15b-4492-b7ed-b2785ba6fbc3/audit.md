# Audit: WindmillGuildDues — Guild Administration

## Scope
OBSERVATION: This review covers only the guild administration surface of the supplied `WindmillGuildDues` contract: `changeMaster` and `setLevyBps`, as requested for swarm unit 1. (source: supplied brief; WindmillGuildDues.sol lines 16-23)
OBSERVATION: The contract declares `guildMaster` and `levyBps` state variables, and the constructor sets `guildMaster` to `msg.sender` at deployment. (source: WindmillGuildDues.sol lines 5-6, 12-14)
UNKNOWN: Refund flow (`refundDues`) and payment/accounting flow (`payMiller`, `duesPool` consistency) were not reviewed in this unit. (source: supplied brief assigning those angles to other swarm units; WindmillGuildDues.sol lines 32-47 not analyzed)

## Findings (ranked worst first)

### Finding 1 — Critical: `changeMaster` has no access control
OBSERVATION: `changeMaster(address next)` is `external` and assigns `guildMaster = next` with no caller check or authorization requirement. (source: WindmillGuildDues.sol lines 16-18)
OBSERVATION: `setLevyBps` restricts changes with `require(msg.sender == guildMaster, "master only")`, and `payMiller` also restricts with the same check. (source: WindmillGuildDues.sol lines 20-21, 43-44)
INFERENCE: Any externally owned account or contract can replace `guildMaster`, gaining the master role that gates levy changes and miller payments; this is a complete administrative takeover risk. (source: WindmillGuildDues.sol lines 16-18, 20-21, 43-44)
UNKNOWN: Whether the deployer or association intended `changeMaster` to be publicly callable is not established. (source: supplied brief and source only; no specification or deployment intent provided)
Recommendation: Require `msg.sender == guildMaster` in `changeMaster`, and consider a two-step transfer (propose/accept) to prevent accidental lockout.

### Finding 2 — High: `changeMaster` accepts zero address, enabling admin lockout
OBSERVATION: `changeMaster` accepts any `address next` value and does not reject `address(0)`. (source: WindmillGuildDues.sol lines 16-18)
INFERENCE: Setting `guildMaster` to `address(0)` would remove the only address that can satisfy the `guildMaster` checks in `setLevyBps` and `payMiller`, permanently disabling those master-only functions unless the contract is redeployed. (source: WindmillGuildDues.sol lines 16-18, 21, 44)
UNKNOWN: Whether an emergency governance or recovery mechanism exists outside this contract is not established. (source: supplied source only; no external governance context provided)
Recommendation: Add `require(next != address(0), "zero master")` and use a two-step ownership transfer pattern.

### Finding 3 — Medium: `setLevyBps` allows unsafe levy values above 100%
OBSERVATION: `setLevyBps(uint256 bps)` only checks `msg.sender == guildMaster` and then sets `levyBps = bps` with no upper bound or sanity limit. (source: WindmillGuildDues.sol lines 20-23)
OBSERVATION: `refundDues` computes `levy = (amount / 10000) * levyBps` and pays `amount - levy`. (source: WindmillGuildDues.sol lines 35-36)
INFERENCE: If `levyBps` is set above 10000, `levy` can exceed `amount`, and Solidity 0.8 checked arithmetic would revert `amount - levy`, blocking refunds for affected members; this is a parameter-safety defect controlled by the master role. (source: WindmillGuildDues.sol lines 20-23, 35-36; Solidity 0.8.24 checked arithmetic as declared at line 2)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
Recommendation: Enforce `require(bps <= 10000, "bps too high")` (or a stricter business maximum) and consider emitting events for admin changes.

## What Could Not Be Checked
UNKNOWN: No compilation, execution, deployment, or test was performed; this audit is a source-only review. (source: supplied WindmillGuildDues.sol; no runtime environment or tool output available)
UNKNOWN: The full economic and accounting impact of unsafe levy values on `levyHeld`, `duesPool`, and member balances was not fully traced because refund/accounting logic is assigned to other swarm units. (source: supplied brief unit split; WindmillGuildDues.sol lines 32-47)
UNKNOWN: No reviewed runtime proof record matching this source was provided. (source: supplied brief evidence policy; no proof catalogue entries supplied)
