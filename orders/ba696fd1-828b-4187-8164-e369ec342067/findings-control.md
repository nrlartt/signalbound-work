# findings-eth-safety.md

# findings

OBSERVATION: claimGrant uses payable(msg.sender).transfer(award), which forwards only 2300 gas to the recipient; if msg.sender is a contract whose receive/fallback needs more than 2300 gas, the transfer reverts and claimGrant reverts with no state change except claimed[seasonId][msg.sender] already set to true, so the member cannot retry and the award is lost. (source: MeadowGrantDesk.sol line 44)

OBSERVATION: sweepPot uses treasury.transfer(rem), which forwards only 2300 gas to the treasury; if treasury is a contract whose receive/fallback needs more than 2300 gas, the transfer reverts and sweepPot reverts, leaving meadowPot[seasonId] at its pre-call value because meadowPot[seasonId] = 0 executes before the transfer. (source: MeadowGrantDesk.sol lines 50-54)

OBSERVATION: claimGrant sets claimed[seasonId][msg.sender] = true before executing payable(msg.sender).transfer(award), so a reentrant call into claimGrant from the recipient's receive/fallback would revert on the claimed check; however, if the recipient contract calls back into fundSeason or votePlot instead, those functions are not protected against reentrancy and could be re-entered while claimGrant is mid-execution. (source: MeadowGrantDesk.sol lines 41-44)

OBSERVATION: sweepPot sets meadowPot[seasonId] = 0 before executing treasury.transfer(rem), so a reentrant call into sweepPot from the treasury's receive/fallback would read meadowPot[seasonId] as 0 and could not drain again through sweepPot; however, the treasury contract could call back into fundSeason to re-deposit into the same season during the transfer. (source: MeadowGrantDesk.sol lines 50-54)

OBSERVATION: activeSeason() returns (block.timestamp - launchedAt) / SEASON with no upper bound, so block.timestamp can advance indefinitely and seasons keep incrementing without any season-closure or finalization mechanism. (source: MeadowGrantDesk.sol lines 13-15)

OBSERVATION: claimGrant computes award = (meadowPot[seasonId] * hiveWeight[msg.sender]) / votesSum[seasonId] with no check that votesSum[seasonId] > 0; if no votes have been cast for that season, votesSum[seasonId] is 0 and the division reverts with a division-by-zero error. (source: MeadowGrantDesk.sol line 42)

INFERENCE: A contract recipient of a claimGrant payout can cause a permanent denial of service by reverting in its receive/fallback, because claimed is set before the transfer and the member cannot reclaim. (source: OBSERVATION lines about claimGrant transfer and claimed flag)

INFERENCE: A contract treasury can cause sweepPot to fail permanently by reverting in its receive/fallback, because meadowPot is zeroed before the transfer and the steward cannot retry without re-funding. (source: OBSERVATION lines about sweepPot transfer and zeroing)

INFERENCE: The absence of a reentrancy guard on claimGrant, votePlot, fundSeason, and sweepPot means reentrancy through external transfers is not structurally prevented, though no executable reentrancy drain trace is established from the source alone. (source: MeadowGrantDesk.sol lines 20-54)

INFERENCE: Because activeSeason() is unbounded and there is no season closure, cross-season solvency and pot finality cannot be determined from the contract shape alone. (source: OBSERVATION line about activeSeason)

UNKNOWN: Whether any deployed contract recipient or treasury address actually requires more than 2300 gas in its receive/fallback cannot be established from the source alone. (source: MeadowGrantDesk.sol lines 44 and 52; no recipient/treasury code supplied)

UNKNOWN: Whether a reentrant call from a claimGrant recipient into votePlot or fundSeason can inflate votes or pots in a way that changes final payouts cannot be established without tracing the full call sequence and final balances. (source: MeadowGrantDesk.sol lines 20-44)

UNKNOWN: Whether block.timestamp manipulation by a miner/validator can shift activeSeason() boundaries to affect voting or claiming cannot be established from the source alone. (source: MeadowGrantDesk.sol lines 13-15)

# limits

This angle covers reentrancy, external calls, transfer() gas limits, and operation ordering only. It does not cover privileged steward access control, meadowPot vs contract balance accounting, rounding dust, votePlot inflation, repeated voting, or claiming without voting; those belong to the other specialist notes.
