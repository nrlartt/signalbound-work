# GroveCouncil panel audit

## Method

OBSERVATION: The listing has 65 lines. Constructor is lines 21-27, moveWeight 31-34, propose 36-40, vote 42-49, execute 51-59, chairVeto 61-64. (source: supplied listing, counted line by line)

OBSERVATION: The four notes cite line numbers that disagree with each other and with the listing; for example the quorum check is cited as line 53, 54 and 61, and it is line 55. This audit uses the listing's numbers. (source: the four notes compared with the listing)

OBSERVATION: The brief and recorded checks carry 0 reviewed proof records, so no impact claim below is an established drain or wraparound. (source: recorded checks for steps 1-4)

## Findings, worst first

### 1. High (hypothesis): the same weight can vote many times (lines 31-33, 45-48)

OBSERVATION: vote adds the live balance weight[msg.sender] to the tally (lines 47-48). Double voting is blocked only by voted[id][msg.sender] (lines 45-46), which is per address. moveWeight (lines 31-33) has no snapshot, lock or checkpoint. (source: lines 31-33, 45-48)

INFERENCE: Trace with totalWeight 100 and Alice holding 10. Alice calls vote(0,true): forVotes 10 and voted[0][Alice] true. Alice calls moveWeight(B,10): Alice 0, B 10, sum still 100. B calls vote(0,true): forVotes 20. Each hop adds another 10, so forVotes can exceed totalWeight. A single member can then meet line 54 (for > against) and line 55 (quorum) alone, limited only by gas. Against votes can be inflated the same way. (source: lines 31-33, 45-48, 54-55)

Fix: record weight at proposal creation (checkpoints or a snapshot) and read that in vote.

### 2. High (hypothesis): execute sets executed after the external call (lines 56-58)

OBSERVATION: The call is on line 56, require(ok) on line 57, and p.executed = true on line 58. Nothing is written before the call. (source: lines 53, 56-58)

INFERENCE: Trace with proposal 0 passed, value v, target a contract T, and council balance B at least 3v. Outer execute(0) passes lines 53-55 and sends v to T. T's receive calls execute(0) again; executed is still false, so the same checks pass and v is sent again. T stops after n calls and returns success. Each frame passes line 57 and sets executed = true. Total sent is n*v. No accounting variable is decremented, so 0.8 checked subtraction does not revert the recursion. The limit is balance: if a nested call lacks funds, line 57 reverts that frame. A small approved payment to a contract could therefore take far more than approved. This needs a proposal that has already passed, which finding 1 makes easy. (source: lines 53-58)

Fix: set executed = true before the call and add a reentrancy guard.

### 3. High/Medium: execute ignores the deadline (lines 51-59, 44)

OBSERVATION: vote requires block.timestamp <= deadline (line 44). execute checks only executed, for > against and quorum (lines 53-55). (source: lines 44, 53-55)

INFERENCE: Trace with a member holding 30 of 100. The member calls propose(T,data,v), then vote(0,true), giving forVotes 30; 120 >= 100 passes quorum, and 30 > 0 passes the majority test. The member then calls execute(0) in the same block. The three-day window never runs, so others cannot vote against in time. Only chairVeto can intervene. With finding 1, any member can do this. (source: lines 36-40, 44-48, 53-58)

Fix: require block.timestamp > p.deadline in execute, ideally with a timelock.

### 4. Low: passed proposals never expire and failed calls stay retryable (lines 53-58)

OBSERVATION: A failed call reverts the whole transaction at line 57, so executed stays false. No expiry or cancel function exists. (source: lines 57-58, whole listing)

INFERENCE: Votes freeze at the deadline (line 44), but a passed proposal stays executable by anyone at any later time. Council balance and target state may have changed since the vote. This is a stale-authorisation risk; it is not a theft by itself. (source: lines 44, 53-58)

Fix: add an execution window after the deadline and a cancel path.

### 5. Low: chair veto is irreversible and the chair is permanent (lines 15, 22, 61-63)

OBSERVATION: chairVeto sets againstVotes to type(uint256).max (line 63). No function lowers it or reassigns chair; chair is set only on line 22. (source: lines 15, 22, 61-63)

INFERENCE: Veto makes line 54 impossible forever, so a vetoed proposal is dead. Afterwards any vote(id,false) with weight above 0 reverts on overflow at line 48, so opposition cannot register. The veto only blocks proposals; it cannot execute anything. It is also the only brake on findings 1-3. A lost or hostile chair key cannot be replaced. (source: lines 48, 54, 61-63)

Fix: make the chair transferable or removable, and decide whether veto should be bounded in time.

### 6. Low: duplicate members inflate totalWeight (lines 23-25)

OBSERVATION: Line 24 assigns weight[members[i]] = weights[i] with =, while line 25 adds weights[i] to totalWeight every iteration. (source: lines 23-25)

INFERENCE: If members repeats an address, its weight is overwritten but totalWeight counts both entries. totalWeight then exceeds the real weight sum and the quorum on line 55 is harder to reach. This is a deployment-time misconfiguration, not an attack. (source: lines 23-25, 55)

Fix: reject duplicates and require equal array lengths.

## Claims from the notes the panel rejected

INFERENCE: The stale-quorum claim is rejected. moveWeight subtracts and adds the same amount, so totalWeight stays equal to the live sum, absent duplicates. The real defect is uncheckpointed vote counting (finding 1). (source: lines 25, 31-33)

INFERENCE: The claim that mismatched constructor arrays inflate totalWeight is rejected. The loop is bounded by members.length (line 23): shorter weights panic on out-of-bounds access and revert, and extra weights are ignored. (source: lines 23-25)

INFERENCE: The claim that a zero totalWeight lets every proposal pass quorum cannot occur. A zero total means every weight is zero, and propose requires weight above 0 (line 37), so no proposal can exist. (source: lines 23-25, 37)

INFERENCE: Self-targeted proposals are not a separate finding. The council would be msg.sender with zero weight, so moveWeight with a nonzero amount would revert, and chairVeto would fail the chair check. A whole-balance send and open receive (line 29) are intended design, not violations. (source: lines 29, 31-33, 61-62)

## Limits

UNKNOWN: Whether a real target contract can re-enter execute in a live deployment, and the actual council balance, member set and gas costs of long hop chains. The panel read source only and had no deployment data. (source: listing only; no execution or proof record)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
