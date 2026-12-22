# MeadowGrantDesk merged audit

Ranked worst first. Each claim is tagged OBSERVATION, INFERENCE, or UNKNOWN and names its source.

## Findings

OBSERVATION: `claimGrant()` sets `claimed[seasonId][msg.sender] = true` before executing `payable(msg.sender).transfer(award)`; if the transfer reverts, the claim flag is already consumed and the member cannot retry. (source: MeadowGrantDesk.sol lines 49-52)

INFERENCE: A contract recipient whose receive/fallback reverts can permanently deny a member their award, because the eligibility flag is consumed before any ETH moves. (source: observation at MeadowGrantDesk.sol lines 49-52)

OBSERVATION: `sweepPot()` sets `meadowPot[seasonId] = 0` before executing `treasury.transfer(rem)`; if the transfer reverts, the recorded pot is zeroed while the ETH remains in the contract, breaking the pot-to-balance mapping. (source: MeadowGrantDesk.sol lines 58-62)

INFERENCE: A failing treasury transfer can make season funds appear swept while they remain in the contract, and the steward cannot retry the sweep without re-funding. (source: observation at MeadowGrantDesk.sol lines 58-62)

OBSERVATION: `claimGrant()` calls `payable(msg.sender).transfer(award)` with no reentrancy guard; `claimed` is set before the transfer, so a reentrant `claimGrant` reverts on the flag, but `votePlot` and `fundSeason` remain callable during the external call. (source: MeadowGrantDesk.sol lines 46-52)

INFERENCE: A reentrant recipient could call `fundSeason` or `votePlot` mid-claim to alter pot or vote state before the outer call finishes, though no complete drain trace is established from source alone. (source: observations at MeadowGrantDesk.sol lines 33-37, 40-44, 46-52)

OBSERVATION: `claimGrant()` divides `(meadowPot[seasonId] * hiveWeight[msg.sender])` by `votesSum[seasonId]` with no zero check; if `votesSum[seasonId]` is 0, Solidity 0.8.24 division-by-zero reverts the transaction. (source: MeadowGrantDesk.sol lines 49-52)

INFERENCE: A season in which every voter had zero hive weight, or no votes were cast, makes every `claimGrant()` call for that season revert. (source: observations at MeadowGrantDesk.sol lines 40-43 and 49-52)

OBSERVATION: `claimGrant()` uses `transfer()`, which forwards only 2300 gas to the recipient; a contract recipient needing more gas causes the claim to revert. (source: MeadowGrantDesk.sol lines 49-52)

OBSERVATION: `sweepPot()` uses `treasury.transfer(rem)` with the same 2300-gas stipend; a contract treasury needing more gas causes the sweep to revert. (source: MeadowGrantDesk.sol lines 58-62)

INFERENCE: Contract recipients or treasuries can cause permanent denial of service for claims and sweeps because `transfer()` cannot forward enough gas for typical contract receive/fallback logic. (source: observations at MeadowGrantDesk.sol lines 49-52 and 58-62)

OBSERVATION: `claimGrant()` computes `award` with integer division, truncating the remainder; the dust remains in `meadowPot[seasonId]` and is never distributed except by steward sweep. (source: MeadowGrantDesk.sol line 50)

INFERENCE: Across many claimants the truncated remainders can accumulate to a material undistributed fraction of the season pot. (source: observation at MeadowGrantDesk.sol line 50)

OBSERVATION: `claimGrant()` multiplies `meadowPot[seasonId]` by `hiveWeight[msg.sender]` before dividing; Solidity 0.8.24 checked arithmetic reverts if the product exceeds `type(uint256).max`, even when the final quotient would fit. (source: MeadowGrantDesk.sol line 50)

INFERENCE: Large pots and weights can cause an overflow revert that blocks claims, though realistic value ranges are not supplied. (source: observation at MeadowGrantDesk.sol line 50)

OBSERVATION: `votePlot()` adds `hiveWeight[msg.sender]` to `plotVotes[s][plotId]` and `votesSum[s]` every call with no limit on repeat voting and no check that the weight is non-zero. (source: MeadowGrantDesk.sol lines 40-43)

INFERENCE: A member can vote repeatedly in the same season, inflating their plot's vote share and `votesSum`, which dilutes other members' awards; zero-weight votes contribute nothing but still mark a choice. (source: observation at MeadowGrantDesk.sol lines 40-43)

OBSERVATION: `votePlot()` records `memberChoice[s][msg.sender] = plotId + 1` but `claimGrant()` never checks whether the caller voted in that season, so a member can claim without having voted. (source: MeadowGrantDesk.sol lines 40-43, 46-52)

INFERENCE: Non-voters can receive grant awards proportional to their weight, undermining the ballot's intent that only participants share the pot. (source: observations at MeadowGrantDesk.sol lines 40-43 and 46-52)

OBSERVATION: `setHiveWeight()` lets the steward change any keeper's weight at any time, including mid-season after votes have been cast. (source: MeadowGrantDesk.sol lines 28-29)

INFERENCE: Mid-season weight changes alter the weight attached to already-cast votes and future claims, letting the steward redistribute awards after voting has begun. (source: observation at MeadowGrantDesk.sol lines 28-29, 40-43)

OBSERVATION: `fundSeason()` is payable and open to any caller for any `seasonId`, with no cap or season-boundary check. (source: MeadowGrantDesk.sol lines 33-37)

INFERENCE: Anyone can inflate a past or future season's pot, distorting award proportions without authorization limits. (source: observation at MeadowGrantDesk.sol lines 33-37)

OBSERVATION: `activeSeason()` computes `(block.timestamp - launchedAt) / SEASON` with no upper bound and no season-closure mechanism; seasons increment indefinitely as time passes. (source: MeadowGrantDesk.sol lines 22-24)

INFERENCE: Cross-season solvency and pot finality cannot be determined from the contract shape alone, and there is no way to close a season to further voting, funding, or claims. (source: observation at MeadowGrantDesk.sol lines 22-24)

UNKNOWN: Whether `launchedAt` can ever be in the future or equal to `block.timestamp` in deployment, because the constructor sets it to `block.timestamp` and no function modifies it. (source: MeadowGrantDesk.sol lines 17-19 and 22-24)

UNKNOWN: The maximum realistic values of `meadowPot[seasonId]` and `hiveWeight[msg.sender]`, so whether the product in `claimGrant()` can approach `type(uint256).max` cannot be established from source alone. (source: MeadowGrantDesk.sol line 50; no value constraints or deployment limits are supplied)

UNKNOWN: Whether `votesSum[seasonId]` can be 0 at claim time in practice, because `setHiveWeight` can set any weight including 0 and no minimum weight or vote-weight validation exists. (source: MeadowGrantDesk.sol lines 28-29 and 40-43)

UNKNOWN: Whether any recipient of `claimGrant` or `sweepPot` is a contract whose receive/fallback requires more than 2300 gas or reverts, because no recipient or treasury code was supplied. (source: MeadowGrantDesk.sol lines 49-52 and 58-62; no recipient/treasury interface provided)

UNKNOWN: Whether a reentrant call from a claim recipient into `votePlot` or `fundSeason` can change final payouts in a way that benefits the attacker, because no full call sequence and final-balance trace was supplied. (source: MeadowGrantDesk.sol lines 33-44 and 46-52; no usage scenario provided)

UNKNOWN: Whether block.timestamp manipulation can shift `activeSeason()` boundaries to affect voting or claiming, because no timestamp-manipulation evidence was supplied. (source: MeadowGrantDesk.sol lines 22-24; no timing evidence provided)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## What I could not check

I could not check runtime values of `block.timestamp`, `launchedAt`, `meadowPot`, `hiveWeight`, or `votesSum` because no execution traces, deployed state, or test results were supplied. I could not verify whether division-by-zero, overflow, or transfer-gas reverts are reachable in actual usage because no caller sequences, weight assignments, funding amounts, or recipient contracts were provided. I could not check how `activeSeason()` interacts with `claimGrant()` and `sweepPot()` across season boundaries from a timing perspective because no block-timestamp or season-transition evidence was supplied. No reviewed runtime proof matches the supplied source, so no exploit is reported as established; all impact claims are source observations or unresolved hypotheses.
