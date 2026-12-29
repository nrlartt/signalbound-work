# Sponsor Withdrawals Audit

## Scope
OBSERVATION: This review covers `withdrawPledge()` and sponsor-facing state in the supplied `PeatlandRestorationSponsorship` contract; custodial control and crew-payment/solvency are not independently re-audited except where they affect sponsor recovery. (source: supplied contract, lines 1-54; step 2 brief)

## Findings (ranked worst first)

### 1. External call before state updates in `withdrawPledge` (reentrancy-risk pattern)
OBSERVATION: `withdrawPledge()` checks `withdrawn[msg.sender]` (line 33), reads `amount` and computes `fee` (lines 34-35), performs `payable(msg.sender).call{value: amount - fee}("")` (line 36), requires success (line 37), then updates `fees`, `withdrawn`, and `totalPledged` (lines 38-40). (source: supplied contract, lines 32-41)
OBSERVATION: `withdrawPledge()` does not set `pledgeOf[msg.sender]` to zero. (source: supplied contract, lines 34-40)
INFERENCE: Because the external call at line 36 happens before lines 38-40, a malicious sponsor contract could attempt reentry while `withdrawn[msg.sender]` is still false. Traced completion hypothesis: any nested frame would still execute checked arithmetic under Solidity 0.8 (line 2); if repeated `totalPledged -= amount` at line 40 exceeds `totalPledged`, the subtraction reverts and the whole transaction rolls back state and ETH transfers. (source: OBSERVATION above; supplied contract, lines 2, 33-40)
Why it matters: The call-before-effects pattern creates a sponsor-withdrawal risk hypothesis and makes accounting sensitive to reentry. (source: OBSERVATION above)

### 2. Withdrawal can revert when processing fee exceeds pledge amount
OBSERVATION: `withdrawPledge()` computes `fee = amount * processingBps / 10000` and sends `amount - fee` (lines 35-36). (source: supplied contract, lines 35-36)
OBSERVATION: `setProcessingBps()` stores any `uint256 bps` with no upper bound (lines 20-23). (source: supplied contract, lines 20-23)
INFERENCE: If `processingBps > 10000`, then `fee > amount` and Solidity 0.8 checked subtraction at line 36 reverts, blocking that sponsor's withdrawal. (source: OBSERVATION above; supplied contract, line 2)
Why it matters: A sponsor may be unable to recover the expected amount through `withdrawPledge()`. (source: OBSERVATION above)

### 3. Sponsor recovery depends on current contract ETH balance
OBSERVATION: `withdrawPledge()` sends `amount - fee` from contract balance and requires send success (lines 36-37); `payCrew()` and `collectFees()` also transfer ETH out (lines 45, 51). (source: supplied contract, lines 36-37, 45, 51)
INFERENCE: Even with a recorded pledge, withdrawal can fail if contract ETH is insufficient at call time. (source: OBSERVATION above)
Why it matters: `pledgeOf` does not by itself guarantee withdrawable ETH. (source: OBSERVATION above)

### 4. Stale `pledgeOf` after withdrawal inflates later pledge records
OBSERVATION: `pledge()` adds `msg.value` to `pledgeOf[msg.sender]` and resets `withdrawn[msg.sender]` to false (lines 27-29); `withdrawPledge()` never clears `pledgeOf[msg.sender]` (lines 34-40). (source: supplied contract, lines 25-41)
INFERENCE: A sponsor who pledges again after withdrawing gets `pledgeOf` equal to old plus new amount. A later withdrawal uses that stored amount (line 34); completion may revert due to insufficient balance or checked `totalPledged` subtraction at line 40, so an overpayment outcome is not established. (source: OBSERVATION above; supplied contract, lines 34-40)
Why it matters: Per-cycle pledge accounting can diverge from deposited amounts. (source: OBSERVATION above)

## What could not be checked
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether `processingBps` can be set above 10000 in intended deployment or governance was not established. (source: supplied contract, lines 20-23; no deployment/governance documents provided)
UNKNOWN: No compilation, execution, deployment, or runtime test was performed. (source: this review was a source-only reading of the supplied contract)
