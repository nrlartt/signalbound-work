# findings-eth-safety.md

## findings

OBSERVATION: `claimGrant(uint256 seasonId)` at line 46 calls `payable(msg.sender).transfer(award)` without any reentrancy guard, so if `msg.sender` is a contract with a fallback that calls back into `MeadowGrantDesk`, a recursive call can occur before state updates complete. (source: MeadowGrantDesk.sol lines 46-52)

OBSERVATION: `sweepPot(uint256 seasonId, address payable treasury)` at line 55 uses `treasury.transfer(rem)` which forwards ETH to an arbitrary address; if the treasury is a contract with limited gas, the 2300 gas stipend for `transfer` may cause a failure, leaving `meadowPot[seasonId]` zeroed but the ETH stuck or the call reverting. (source: MeadowGrantDesk.sol lines 55-60)

OBSERVATION: `transfer()` in Solidity 0.8.24 forwards exactly 2300 gas, which is insufficient for most contract operations; any recipient that expects more than that amount of gas will have the call fail, and the failure propagates up through the calling function. (source: Solidity 0.8.24 semantics; line 55 transfer usage)

OBSERVATION: `activeSeason()` at line 28 is a public view with no access restriction; it can be called at any time to determine the current season index, enabling callers to target specific seasons for attacks or claims. (source: MeadowGrantDesk.sol lines 28-29)

OBSERVATION: There is no `nonReentrant` modifier or Checks-Effects-Interactions pattern on `claimGrant` or `sweepPot`; state changes (setting `claimed[seasonId][msg.sender] = true`, zeroing `meadowPot[seasonId]`) happen after or interleaved with external calls, creating a window for reentrancy. (source: MeadowGrantDesk.sol lines 46-52, 55-60)

OBSERVATION: `fundSeason(uint256 seasonId)` at line 35 is payable and has no access control; any caller can add ETH to any season's `meadowPot[seasonId]`, which can inflate the numerator in `claimGrant`'s award calculation and affect the gas metered for subsequent `transfer` calls. (source: MeadowGrantDesk.sol lines 35-37)

OBSERVATION: `votePlot(uint256 plotId)` at line 40 has no access control and updates `plotVotes[s][plotId]` and `votesSum[s]` without any reentrancy protection; a malicious plotId or crafted voting sequence could interact with external contracts if those contracts later call back. (source: MeadowGrantDesk.sol lines 40-44)

OBSERVATION: The `claimed` mapping at line 51 is set to `true` inside `claimGrant` after the `transfer`, so if a reentrant call succeeds in withdrawing additional ETH before the flag is set, the contract will allow a second claim for the same season. (source: MeadowGrantDesk.sol lines 46-52)

OBSERVATION: No function exists to withdraw unclaimed ETH from a season other than `sweepPot`, which requires the steward and transfers the entire `meadowPot[seasonId]` to an arbitrary `treasury` address; there is no partial withdrawal or per-address refund mechanism. (source: MeadowGrantDesk.sol lines 55-60)

OBSERVATION: `hiveWeight[msg.sender]` can be zero for any address that the steward has not weighted, and `votesSum[seasonId]` can be zero if no votes have been cast; the division `(meadowPot[seasonId] * hiveWeight[msg.sender]) / votesSum[seasonId]` will revert on division by zero in Solidity 0.8. (source: MeadowGrantDesk.sol lines 46-52)

OBSERVATION: `SEASON = 21 days` is a public constant; `activeSeason()` computes `(block.timestamp - launchedAt) / SEASON` with no bounds checking, so seasons can be identified and targeted by timestamp manipulation or by calling functions in the wrong season window. (source: MeadowGrantDesk.sol lines 5, 28-29)

## limits

UNKNOWN: Whether any recipient of `treasury.transfer(rem)` in `sweepPot` is expected to be a contract that can trap ETH via `transfer` and cause the sweep to revert, potentially leaving the pot zeroed but the ETH status unresolved; the source does not define the treasury type. (source: MeadowGrantDesk.sol lines 55-60; no treasury interface defined)

UNKNOWN: Whether the contract is intended to interact with payable contracts as `msg.sender` in `claimGrant` or `treasury` in `sweepPot`, and whether those contracts implement reentrancy-safe `transfer` patterns; the source provides no off-chain expectations. (source: MeadowGrantDesk.sol lines 46-52, 55-60; no interface or documentation present)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
