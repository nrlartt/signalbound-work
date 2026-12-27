# KarstAcousticBounty Audit

## Scope
OBSERVATION: The reviewed artifact is the Solidity source for `KarstAcousticBounty` supplied in the brief (`pragma solidity ^0.8.24`), containing `stakeMonitoringBond`, `emergencySweep`, `releaseBond`, and `claimSensorReward`. (source: supplied brief, KarstAcousticBounty.sol lines 1-53)
UNKNOWN: No deployment address, compiler run, test suite, transaction trace, or external specification was provided for review. (source: supplied brief only)

## Findings (worst first)

### 1. Unrestricted emergency sweep — KarstAcousticBounty.sol, lines 21-25
OBSERVATION: `emergencySweep(address payable recipient)` is `external`, performs no caller authorization check, reads the full contract balance, and forwards it to the caller-supplied `recipient` via low-level call. (source: supplied brief, KarstAcousticBounty.sol lines 21-25)
INFERENCE: Any account can trigger transfer of the contract's entire ETH balance to an arbitrary address, which would defeat the intended custody of staked bonds and reward funds. (source: supplied brief, KarstAcousticBounty.sol lines 21-25; lines 14-18, 50-51 show ETH is held/paid by the contract)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Reentrancy window with post-call unchecked accounting — KarstAcousticBounty.sol, lines 28-36
OBSERVATION: `releaseBond(uint256 amount)` checks `deposits[msg.sender] >= amount`, then makes an external call `msg.sender.call{value: amount}("")` before updating state, and decreases `deposits[msg.sender]` and `totalLocked` inside an `unchecked` block. (source: supplied brief, KarstAcousticBounty.sol lines 29-35)
INFERENCE: Because state is updated after the external call and subtraction is unchecked, a reentrant caller could re-enter before the outer accounting update; the unchecked subtraction also means an inconsistent state could wrap rather than revert if reached. (source: supplied brief, KarstAcousticBounty.sol lines 29-35)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 3. Weak reward-claim authorization/digest — KarstAcousticBounty.sol, lines 39-52
OBSERVATION: `claimSensorReward` builds `h = keccak256(abi.encodePacked(msg.sender, epochId, rewardWei))` with no EIP-191 prefix, domain separator, chain ID, or contract address, verifies it with raw `ecrecover(...) == warden`, marks `claimedEpoch[epochId]`, then pays `rewardWei` from the contract balance. (source: supplied brief, KarstAcousticBounty.sol lines 43-51)
INFERENCE: The missing domain binding creates a risk of signature replay across deployments/chains where the same warden key is used, and raw `ecrecover` accepts malleable signature values; `rewardWei` is also not checked against available funds or a stored reward amount. (source: supplied brief, KarstAcousticBounty.sol lines 43-51)
UNKNOWN: Warden key management, off-chain signing format, intended reward economics, and whether `ecrecover` returning `address(0)` is operationally possible are not established. (source: supplied brief, KarstAcousticBounty.sol lines 43-48 only)

## What could not be checked
OBSERVATION: This review was limited to reading the supplied source text. (source: supplied brief)
UNKNOWN: No compilation, static analysis, deployment, runtime execution, fuzzing, or independent proof-of-concept was performed. (source: this review process; no tool execution)
UNKNOWN: No reviewed runtime proof matches the supplied source. (source: supplied brief evidence policy; no reviewed proof record provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
