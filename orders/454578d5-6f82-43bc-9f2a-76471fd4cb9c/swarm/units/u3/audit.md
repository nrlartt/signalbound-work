# Field Crew Payments and Solvency Audit

## Scope
OBSERVATION: This review covers `payCrew()`, `collectFees()`, `totalPledged`, `fees`, and their interaction with `pledge()` and `withdrawPledge()` in the supplied `PeatlandRestorationSponsorship` contract. (source: supplied contract, lines 1-54)

## Findings (ranked worst first)

### 1. Crew payments consume pooled pledges and can block later sponsor withdrawals
OBSERVATION: `payCrew(address payable crew, uint256 amount)` requires `msg.sender == peatWarden`, calls `crew.transfer(amount)`, then executes `totalPledged -= amount`. (source: supplied contract, lines 43-47)
OBSERVATION: `withdrawPledge()` later executes `totalPledged -= amount` using the sponsor's stored `pledgeOf[msg.sender]`. (source: supplied contract, lines 34-40)
INFERENCE: `totalPledged` is an aggregate pool, not a per-sponsor reserve. If crew payments reduce it below an individual sponsor's recorded `pledgeOf`, that sponsor's later `withdrawPledge()` can revert through checked subtraction at line 40, and the contract may also lack enough ETH for the expected transfer. (source: OBSERVATION above; supplied contract, lines 34-47)
Why it matters: Field crew payments can make sponsor recovery fail even though the sponsor's own pledge was recorded. (source: OBSERVATION above)

### 2. Stale `pledgeOf` makes re-pledging after withdrawal inconsistent with `totalPledged`
OBSERVATION: `pledge()` adds `msg.value` to `pledgeOf[msg.sender]` and resets `withdrawn[msg.sender]` to false. (source: supplied contract, lines 25-29)
OBSERVATION: `withdrawPledge()` never sets `pledgeOf[msg.sender]` to zero. (source: supplied contract, lines 34-40)
OBSERVATION: `payCrew()` reduces `totalPledged` but does not reduce any sponsor's `pledgeOf`. (source: supplied contract, lines 43-47)
INFERENCE: A sponsor who withdraws and later pledges again has `pledgeOf` equal to the old plus new amount, while `totalPledged` reflects only the new deposit minus any crew payments. A later withdrawal uses the inflated stored amount and can revert at `totalPledged -= amount` (line 40) or fail to send the expected ETH. (source: OBSERVATION above; supplied contract, lines 25-47)
Why it matters: Per-cycle pledge accounting can diverge from deposited amounts and from the aggregate pool. (source: OBSERVATION above)

### 3. `payCrew()` performs no amount validation beyond the implicit underflow check
OBSERVATION: `payCrew()` accepts any `uint256 amount`, requires only `msg.sender == peatWarden`, calls `crew.transfer(amount)`, then subtracts `amount` from `totalPledged`. (source: supplied contract, lines 43-47)
INFERENCE: An amount greater than `totalPledged` reverts at line 46 due to Solidity 0.8 checked subtraction; an amount of zero is accepted and transfers zero ETH. The function does not explicitly check `amount <= totalPledged` or `amount <= address(this).balance`. (source: OBSERVATION above; supplied contract, lines 2, 43-47)
Why it matters: The warden can attempt payments that revert, and zero-value crew payments are allowed. (source: OBSERVATION above)

### 4. Fees are tracked separately but not reserved against crew payments
OBSERVATION: `withdrawPledge()` adds `fee` to `fees` and reduces `totalPledged` by the full `amount`. (source: supplied contract, lines 35-40)
OBSERVATION: `collectFees()` transfers `fees` to `peatWarden` and sets `fees = 0`. (source: supplied contract, lines 49-52)
INFERENCE: The intended invariant is that contract ETH equals `totalPledged + fees`; crew payments reduce `totalPledged` but not `fees`, so fees remain collectible only if ETH was not already paid out for crews. If crew payments exhaust ETH that also backs fees, `collectFees()` can revert at `transfer`. (source: OBSERVATION above; supplied contract, lines 35-52)
Why it matters: Fee accounting can become inconsistent with available ETH after crew payments. (source: OBSERVATION above)

## What could not be checked
UNKNOWN: Whether crew payments are intended to be drawn from a pooled pledge balance or from a separate treasury was not established. (source: supplied contract and brief; no deployment or governance documents provided)
UNKNOWN: Whether `processingBps` can exceed 10000 in intended deployment was not established. (source: supplied contract, lines 20-23; no governance documents provided)
UNKNOWN: No compilation, execution, deployment, or runtime test was performed. (source: this review was a source-only reading of the supplied contract)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
