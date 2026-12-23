# findings-eth-safety.md

## findings

OBSERVATION: collectPayout transfers due to msg.sender via payable(msg.sender).transfer(due) without any reentrancy guard; a malicious caller could re-enter before the transfer completes and read or modify taken[monthId][msg.sender] and other state. (source: MooringLineVote.sol lines 46-52, specifically the transfer call on line 51)

OBSERVATION: clearPot transfers rem to sink via sink.transfer(rem) on line 59; if sink is a contract with a receive or fallback function that falls short of 2300 gas, the transfer will fail and revert the entire call, leaving linePot[monthId] already zeroed. (source: MooringLineVote.sol lines 57-59)

OBSERVATION: The contract uses no reentrancy protection (e.g., Checks-Effects-Interactions pattern, reentrancy guard, or non-reentrant modifier) in either collectPayout or clearPot. (source: MooringLineVote.sol entire file; no such modifier or pattern present)

OBSERVATION: MONTH is defined as 28 days (uint256 constant), and activeMonth() computes (block.timestamp - openedAt) / MONTH; month boundaries occur at exact multiples of 28 days from openedAt, which may not align with calendar months and could shift relative to external schedules. (source: MooringLineVote.sol lines 5-6 and 29-30)

OBSERVATION: transfer() in Solidity 0.8.24 forwards exactly 2300 gas; if the recipient is a contract with a receive() external or fallback() external that is not payable or that reverts, the transfer will consume all 2300 gas and revert, potentially stranding funds. (source: Solidity 0.8.24 semantics; lines 51 and 59 use transfer)

OBSERVATION: No explicit check ensures that collectPayout or clearPot are called within the intended month boundary; a caller could attempt collection or clearing at any block timestamp, and the activeMonth() calculation may produce unexpected results if called near month boundaries. (source: MooringLineVote.sol lines 29-30 and 46-52)

## limits

UNKNOWN: Whether any specific recipient address targeted by collectPayout or clearPot is a contract with a receive/fallback that reverts under 2300 gas cannot be determined without knowing the runtime code of those addresses. (source: MooringLineVote.sol lines 51 and 59; recipient runtime code not supplied)

UNKNOWN: The exact timing of month boundary transitions relative to off-chain schedules or user expectations cannot be established from the contract source alone; it requires deployment-time context and off-chain calendar alignment. (source: MooringLineVote.sol lines 5-6, 29-30; no off-chain schedule provided)

UNKNOWN: Whether any external contract interacts with MooringLineVote in ways that add reentrancy or other safety layers cannot be checked because no other contracts or interfaces were supplied. (source: MooringLineVote.sol entire file; no external contract references present)

UNKNOWN: The actual ETH balance held by the contract versus the linePot tracking cannot be reconciled from this angle without tracing all inflows and outflows, including possible self-destruct or forced transfers, which is an accounting concern outside the eth-safety angle. (source: MooringLineVote.sol lines 35-37, 46-52, 54-60; accounting angle not assigned to this specialist)
