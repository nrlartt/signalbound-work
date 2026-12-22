# MeadowGrantDesk math specialist note

## findings

OBSERVATION: `activeSeason()` divides `(block.timestamp - launchedAt)` by `SEASON` (21 days) with no guard against `launchedAt` being in the future, which would underflow in Solidity 0.8.24 and revert; if `launchedAt` equals `block.timestamp`, the season is 0. (source: MeadowGrantDesk.sol lines 22-24)

OBSERVATION: `votePlot()` reads `hiveWeight[msg.sender]`, which defaults to 0 when unset, and adds it to `plotVotes[s][plotId]` and `votesSum[s]` without checking that the weight is non-zero. (source: MeadowGrantDesk.sol lines 40-43)

OBSERVATION: `claimGrant()` divides `(meadowPot[seasonId] * hiveWeight[msg.sender])` by `votesSum[seasonId]`; if `votesSum[seasonId]` is 0, Solidity 0.8.24 division-by-zero reverts the transaction. (source: MeadowGrantDesk.sol lines 49-52)

OBSERVATION: `claimGrant()` computes `award` using integer division, truncating any remainder; the truncated dust stays in `meadowPot[seasonId]` and is never distributed. (source: MeadowGrantDesk.sol lines 49-52)

OBSERVATION: `claimGrant()` multiplies `meadowPot[seasonId]` by `hiveWeight[msg.sender]` before dividing by `votesSum[seasonId]`; Solidity 0.8.24 checked arithmetic reverts on overflow if the product exceeds `type(uint256).max`. (source: MeadowGrantDesk.sol line 50)

OBSERVATION: `sweepPot()` reads `meadowPot[seasonId]` into `rem`, zeroes the mapping entry, then transfers `rem`; no arithmetic is performed on `rem` beyond the assignment. (source: MeadowGrantDesk.sol lines 58-62)

OBSERVATION: `fundSeason()` adds `msg.value` to `meadowPot[seasonId]` using checked addition; a deposit that overflows `uint256` reverts. (source: MeadowGrantDesk.sol line 33)

INFERENCE: A caller who votes with `hiveWeight[msg.sender] == 0` contributes nothing to `votesSum[s]`, so a season can reach `claimGrant()` with `votesSum[seasonId] == 0` if every voter had zero weight, causing a division-by-zero revert. (source: observations at MeadowGrantDesk.sol lines 40-43 and 49-52)

INFERENCE: Integer division in `claimGrant()` loses the fractional remainder per claimant; with many claimants the accumulated dust can be a material fraction of `meadowPot[seasonId]` and remains undistributed unless swept by the steward. (source: observation at MeadowGrantDesk.sol line 50)

INFERENCE: The multiplication-before-division ordering in `claimGrant()` risks an overflow revert for large pot and weight values even when the final quotient would fit in `uint256`; reordering to divide first would avoid some overflows but introduce rounding differences. (source: observation at MeadowGrantDesk.sol line 50)

UNKNOWN: Whether `launchedAt` can ever be in the future or equal to `block.timestamp` in deployment, because the constructor only sets it to `block.timestamp` and no function modifies it. (source: MeadowGrantDesk.sol lines 17-19 and 22-24)

UNKNOWN: The maximum realistic values of `meadowPot[seasonId]` and `hiveWeight[msg.sender]`, so whether the product in `claimGrant()` can approach `type(uint256).max` cannot be established from source alone. (source: MeadowGrantDesk.sol line 50; no value constraints or deployment limits are supplied)

UNKNOWN: Whether `votesSum[seasonId]` can be 0 at claim time in practice, because `setHiveWeight` can set any weight including 0 and no minimum weight or vote-weight validation exists. (source: MeadowGrantDesk.sol lines 28-29 and 40-43)

## limits

UNKNOWN: I could not check the runtime values of `block.timestamp`, `launchedAt`, `meadowPot`, `hiveWeight`, or `votesSum` because no execution traces, deployed state, or test results were supplied. (source: MeadowGrantDesk.sol entire contract; no runtime evidence provided)

UNKNOWN: I could not verify whether division-by-zero or overflow reverts are reachable in actual usage, because no caller sequences, weight assignments, or funding amounts were provided. (source: MeadowGrantDesk.sol lines 28-52; no usage scenario supplied)

UNKNOWN: I could not check how `activeSeason()` interacts with `claimGrant()` and `sweepPot()` across season boundaries from a timing perspective, because no block-timestamp manipulation or season-transition evidence was supplied. (source: MeadowGrantDesk.sol lines 22-24, 49-52, 58-62; no timing evidence provided)
