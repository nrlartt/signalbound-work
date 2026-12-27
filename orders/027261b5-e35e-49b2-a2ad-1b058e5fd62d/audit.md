# LiftCaissonBond Toll Share Bookkeeping Audit

## Findings

1. Later deposits overwrite the credited boatman
OBSERVATION: `lodgeDeposit(uint256 caissonId, address boatman)` executes `caissonDeposit[caissonId] += msg.value;` and then `boatmanOf[caissonId] = boatman;`. (source: supplied LiftCaissonBond source, lines 26-30)
INFERENCE: If multiple deposits use the same `caissonId`, the accumulated balance becomes claimable only by the most recent `boatman`, while earlier depositors lose their refund path. (source: OBSERVATION above)
UNKNOWN: Whether `caissonId` is intended to be unique per deposit or reused across passages could not be established from the supplied source. (source: supplied source only; no specification or tests provided)

2. Toll share is truncated by division before multiplication
OBSERVATION: `refundDeposit` computes `uint256 share = (amt / 10000) * tollShareBps;`. (source: supplied LiftCaissonBond source, lines 33-38)
INFERENCE: For deposit amounts not divisible by 10000, the integer division discards remainder before applying `tollShareBps`, so the collected toll share is smaller than a proportional calculation would produce. (source: OBSERVATION above)
UNKNOWN: Whether this truncation is an accepted accounting convention could not be established from the supplied source. (source: supplied source only; no accounting specification provided)

3. Sweep pays out before clearing state, with no reentrancy guard
OBSERVATION: `sweepTollShares(address payable canalTrust)` reads `amount = collectedTollShares`, calls `canalTrust.call{value: amount}("")`, requires success, and only then sets `collectedTollShares = 0`. (source: supplied LiftCaissonBond source, lines 43-50)
INFERENCE: If `canalTrust` is a contract that reenters during the external call, it may observe or interact with the still-nonzero `collectedTollShares` before the function completes. (source: OBSERVATION above)
UNKNOWN: Whether `canalTrust` is expected to be an EOA or a trusted contract could not be established from the supplied source. (source: supplied source only; no deployment or trust assumptions provided)

## What Could Not Be Checked
OBSERVATION: No tests, deployment configuration, or reviewed proof record was supplied. (source: task brief and supplied source only)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
