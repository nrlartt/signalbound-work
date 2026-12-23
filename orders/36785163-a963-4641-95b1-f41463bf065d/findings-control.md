# findings-eth-safety.md

# findings-eth-safety.md

## findings

OBSERVATION: collectPayout uses payable(msg.sender).transfer(due), which forwards only 2300 gas to the recipient; if msg.sender is a contract whose receive/fallback needs more than 2300 gas, the transfer reverts and the whole payout fails. (source: MooringLineVote.sol line 49)
OBSERVATION: clearPot uses sink.transfer(rem), which forwards only 2300 gas to the sink; if the sink is a contract whose receive/fallback needs more than 2300 gas, the transfer reverts and the pot cannot be cleared. (source: MooringLineVote.sol line 60)
OBSERVATION: collectPayout sets taken[monthId][msg.sender] = true before the transfer, but the transfer itself is an external call that can re-enter this contract; no reentrancy guard (such as nonReentrant) is present anywhere in the contract. (source: MooringLineVote.sol lines 47-49)
OBSERVATION: clearPot zeroes linePot[monthId] before calling sink.transfer(rem); if the sink is a contract that re-enters clearPot for the same monthId, linePot[monthId] is already 0 so a second call transfers 0, but the state change precedes the external call. (source: MooringLineVote.sol lines 56-60)
OBSERVATION: activeMonth() computes (block.timestamp - openedAt) / MONTH with no upper bound on monthId; callers can pass arbitrarily large monthId values to seedPot, castBallot, collectPayout, and clearPot, addressing unbounded mapping slots. (source: MooringLineVote.sol lines 17-19, 26-27, 31-32, 43-44, 55-56)
OBSERVATION: collectPayout divides linePot[monthId] by ballotsTotal[monthId]; if ballotsTotal[monthId] is 0, the division reverts with a division-by-zero error, so any collectPayout call for a month with no ballots fails entirely. (source: MooringLineVote.sol line 46)
OBSERVATION: clearPot is restricted to harbourClerk and transfers the entire remaining linePot[monthId] to an arbitrary sink address chosen by the clerk; there is no limit on the amount and no whitelist on the sink. (source: MooringLineVote.sol lines 55-60)
OBSERVATION: collectPayout transfers due to msg.sender with no cap on the amount other than linePot[monthId]; a caller with high seniority relative to ballotsTotal can claim a large fraction of the pot in a single call. (source: MooringLineVote.sol lines 43-49)
OBSERVATION: The contract holds ETH in linePot entries but never exposes its actual ETH balance (address(this).balance) for comparison; solvency across months cannot be verified from the contract's own view. (source: MooringLineVote.sol lines 1-64, no balance-exposure function)
OBSERVATION: There is no function to withdraw ETH accidentally sent directly to the contract (e.g. via plain transfer to the contract address); such ETH is not tracked by linePot and has no recovery path. (source: MooringLineVote.sol lines 1-64, no fallback/receive function)

## limits

UNKNOWN: Whether a reentrancy call from a recipient contract during collectPayout or clearPot can actually drain funds or cause loss cannot be established from source alone; it depends on the recipient's code and whether re-entry leads to a state-changing action. (source: MooringLineVote.sol lines 43-60; no recipient code available)
UNKNOWN: Whether the 2300-gas stipend of transfer() is sufficient for a specific contract recipient or sink cannot be established without knowing that contract's receive/fallback implementation. (source: MooringLineVote.sol lines 49, 60; no recipient/sink code available)
UNKNOWN: The exact month boundary timing and whether block.timestamp manipulation by a miner could shift activeMonth() results cannot be established from source alone; it depends on chain conditions. (source: MooringLineVote.sol lines 17-19; no chain data available)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## summary

This step reviewed MooringLineVote.sol from the ETH-safety angle: transfer() 2300-gas limits for contract recipients, sink address risks, absent reentrancy protection, and month boundary timing. It did not cover harbourClerk powers, clearPot misuse beyond gas/reentrancy, seniority edits, linePot versus real ETH balance, rounding dust, ballot inflation, switching projects, or collecting without voting — those belong to the other specialists' notes.
