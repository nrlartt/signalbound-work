# Deposit Accounting and Berth Reuse

## Scope
OBSERVATION: This review covers `bookBerth` (lines 24-32), `settleBerth` (lines 34-44), `accruedLayFees` (line 9), and `withdrawLayFees` (lines 46-52) only as they affect deposit accounting and berth reuse. (source: supplied contract, lines 9, 24-52)
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied source and limited proof catalogue)
UNKNOWN: Privilege/authentication and reentrancy behavior were not reviewed because they are assigned to other swarm units. (source: task brief; other units responsible)

## Findings (ranked worst first)
No findings in this scope. The supplied source shows `settleBerth` zeroes `berthDeposit[berthId]` after settlement and `bookBerth` requires `berthDeposit[berthId] == 0`, so a settled berth can be booked again; `bookBerth` also resets `settled[berthId] = false`. (source: supplied contract, lines 24-44)

## What could not be checked
UNKNOWN: Whether berth reuse after settlement is intended business behavior or a defect is not established. (source: supplied contract only; no requirements document)
UNKNOWN: Whether `shipwrightOf[berthId]` is overwritten safely on reuse, or whether stale state can affect accounting, is not established beyond the supplied source. (source: supplied contract, lines 24-44)
UNKNOWN: Contract ETH balance sufficiency, fee rounding effects, and real-world caller behavior were not observed. (source: supplied contract only; no runtime traces or tests)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
