# findings-math.md

# MooringLineVote — arithmetic specialist note

## findings

OBSERVATION: activeMonth() computes (block.timestamp - openedAt) / MONTH with MONTH = 28 days; both operands are uint256 and block.timestamp >= openedAt, so the subtraction cannot underflow and the division is exact integer division with no rounding mode specified. (source: MooringLineVote.sol lines 20-22)

OBSERVATION: castBallot() adds walkSeniority[msg.sender] to projectBallots[m][projectId] and ballotsTotal[m] using plain +=; Solidity 0.8.24 checked arithmetic reverts on overflow rather than wrapping. (source: MooringLineVote.sol lines 40-42)

OBSERVATION: collectPayout() computes due = (linePot[monthId] * walkSeniority[msg.sender]) / ballotsTotal[monthId]; the multiplication is checked and can revert on overflow, and the division reverts if ballotsTotal[monthId] is zero. (source: MooringLineVote.sol lines 47-49)

OBSERVATION: linePot[monthId] is incremented by msg.value in seedPot() and read in collectPayout() and clearPot(); there is no function that reads address(this).balance, so the tracked pot may diverge from the contract's actual ETH balance. (source: MooringLineVote.sol lines 33-34, 47, 57-58)

OBSERVATION: clearPot() reads linePot[monthId] into rem, zeroes linePot[monthId], then transfers rem to sink; the tracked pot is reset to zero before the external transfer completes. (source: MooringLineVote.sol lines 56-59)

INFERENCE: collectPayout() can revert with division by zero when ballotsTotal[monthId] is zero but linePot[monthId] is non-zero, because no guard checks ballotsTotal[monthId] > 0 before the division. (source: MooringLineVote.sol lines 47-49)

INFERENCE: collectPayout() truncates the quotient (linePot * seniority) / ballotsTotal, discarding any remainder; the dust remains in linePot[monthId] and is never redistributed, so per-month rounding dust accumulates in the tracked pot. (source: MooringLineVote.sol lines 47-49)

INFERENCE: because linePot is a tracked mapping rather than a live balance read, seedPot() can overstate the pot relative to actual ETH received if ETH leaves the contract by another path, and clearPot() can transfer more than the contract holds if linePot exceeds address(this).balance. (source: MooringLineVote.sol lines 33-34, 56-59)

INFERENCE: repeated calls to castBallot() in the same month accumulate seniority into ballotsTotal[m] without any cap, so a single roper can inflate the denominator and shrink every other participant's due share. (source: MooringLineVote.sol lines 40-42)

UNKNOWN: whether linePot[monthId] ever exceeds address(this).balance at the time clearPot() or collectPayout() executes, because no function in the supplied source reads the actual ETH balance and no external ETH-exit path is visible in the code provided. (source: MooringLineVote.sol lines 33-34, 47, 56-59; reviewed the full supplied contract for balance reads)

UNKNOWN: the maximum safe value of walkSeniority before (linePot * seniority) overflows uint256, because no seniority bounds or caps are defined in the source and no input constraints are observable. (source: MooringLineVote.sol lines 25-27, 40-42)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

This angle covers only arithmetic: rounding, precision, division by zero, and the flow of a number from input to balance. It does not cover access control, voting mechanics, reentrancy, transfer() gas limits, or sink-address risks, which belong to the other specialist angles.
