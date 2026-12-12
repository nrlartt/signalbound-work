# findings-permissions.md

## Summary
I read GroveCouncil.sol to identify every access control, role, and path that skips or weakens one. I located the vote-weight mechanism, proposal creation and execution flow, quorum and totalWeight handling, chair veto logic, and permission boundaries for deposits and proposals. I did not compile, run, or deploy anything. This step did not produce the merged audit.md report or the other three specialist notes.

## Findings

OBSERVATION: moveWeight has no role restriction; any external caller can shift weight between any two addresses (source: GroveCouncil.sol line 33, function moveWeight, no require on msg.sender)

INFERENCE: an attacker can move weight from a member who has already voted to a fresh address, then vote again on the same proposal from that fresh address because voted[id][msg.sender] is tracked per address only (source: GroveCouncil.sol line 33 moveWeight and line 36 voted[id][msg.sender])

OBSERVATION: execute sets p.executed = true only after the external call p.target.call{value: p.value}(p.data) succeeds (source: GroveCouncil.sol line 55-56, function execute)

INFERENCE: a target contract that re-enters execute for the same proposal before p.executed is set can cause the proposal to execute twice, potentially transferring value twice (source: GroveCouncil.sol line 55-56, function execute, call-before-update ordering)

OBSERVATION: when p.target.call{value: p.value}(p.data) returns false, require(ok, "call") reverts and p.executed = true is never reached, leaving the proposal executable forever (source: GroveCouncil.sol line 55-56, function execute)

OBSERVATION: execute has no deadline check; it only requires !p.executed, p.forVotes > p.againstVotes, and p.forVotes * 4 >= totalWeight (source: GroveCouncil.sol line 52-54, function execute)

INFERENCE: a proposal can be executed while voting is still open because execute never compares block.timestamp to p.deadline (source: GroveCouncil.sol line 52-54, function execute, and line 44 where deadline is set in propose)

OBSERVATION: totalWeight is accumulated only in the constructor and is never updated by moveWeight (source: GroveCouncil.sol line 16-20 constructor and line 33-34 moveWeight)

INFERENCE: the quorum check p.forVotes * 4 >= totalWeight compares current votes against a stale construction-time total, so weight moved after construction changes the effective quorum threshold without the contract knowing (source: GroveCouncil.sol line 54 quorum check and line 33-34 moveWeight)

OBSERVATION: the constructor does not require members.length == weights.length; a mismatch causes silent weight loss or excess totalWeight (source: GroveCouncil.sol line 14-20, constructor loop uses members.length only)

OBSERVATION: chairVeto sets proposals[id].againstVotes = type(uint256).max and is callable only by msg.sender == chair (source: GroveCouncil.sol line 59-62, function chairVeto)

INFERENCE: after chairVeto, p.forVotes > p.againstVotes is impossible because againstVotes is at the uint256 maximum, so the proposal is permanently rejected unless the value wraps (source: GroveCouncil.sol line 53 require p.forVotes > p.againstVotes and line 61 againstVotes = type(uint256).max)

INFERENCE: a later vote adding to againstVotes after chairVeto would overflow and revert under Solidity 0.8 checked arithmetic, so the chair can lock a proposal against further against votes (source: GroveCouncil.sol line 47-48 vote increments againstVotes and line 61 chairVeto sets it to max)

OBSERVATION: there is no function to transfer, renounce, or remove the chair; chair is set once in the constructor and never reassigned (source: GroveCouncil.sol line 15 chair = msg.sender and no other assignment to chair)

OBSERVATION: receive() external payable allows anyone to deposit ETH into the council contract (source: GroveCouncil.sol line 9-10, receive function)

OBSERVATION: propose accepts an arbitrary target address and arbitrary value, so a proposal can target the council itself and send its whole balance (source: GroveCouncil.sol line 40-41, function propose, target and value are unrestricted)

OBSERVATION: propose requires weight[msg.sender] > 0, so only addresses with recorded weight can propose (source: GroveCouncil.sol line 42, function propose, require check)

OBSERVATION: vote requires block.timestamp <= p.deadline, so voting reverts after the deadline (source: GroveCouncil.sol line 43, function vote, require check)

OBSERVATION: execute requires !p.executed, p.forVotes > p.againstVotes, and p.forVotes * 4 >= totalWeight; any failed check leaves the proposal in its current state and executable later if the preconditions become true (source: GroveCouncil.sol line 52-54, function execute)

OBSERVATION: execute performs p.target.call{value: p.value}(p.data) with no zero-address guard on p.target (source: GroveCouncil.sol line 55, function execute)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
