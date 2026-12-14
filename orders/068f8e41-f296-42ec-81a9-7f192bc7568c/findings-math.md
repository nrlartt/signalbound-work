# WeatherCover math audit — findings-math.md

## Summary
I read the WeatherCover source for arithmetic: rounding, precision, division by zero, and how each number travels from input to balance. I found no division, modulo, or rounding operations; the only arithmetic is premium validation, capacity accounting, reserved accumulation, and payout transfer. I could not check runtime balances, deployed bytecode, or whether the contract ever holds enough ETH to cover its reserved obligations.

## Findings

OBSERVATION: `buy` validates premium with `msg.value * 10 >= cover`, which is exact integer multiplication with no rounding or division; a 10% premium means cover can be at most ten times msg.value, and any remainder is simply truncated by the comparison (source: WeatherCover.sol, line 33).

INFERENCE: Because Solidity 0.8.24 uses checked arithmetic, `msg.value * 10` reverts on overflow rather than wrapping, so an extremely large msg.value cannot silently bypass the premium check (source: WeatherCover.sol, line 33; Solidity 0.8 checked arithmetic).

OBSERVATION: `buy` checks `cover <= address(this).balance - reserved` before increasing reserved; the subtraction is checked and reverts if reserved exceeds the current balance (source: WeatherCover.sol, line 34).

INFERENCE: `reserved` only ever increases in `buy` and is never decreased by `claim` or any other function, so the capacity check grows stricter over time and can permanently block new policies even after payouts or expirations (source: WeatherCover.sol, lines 34–37).

OBSERVATION: `claim` pays `p.cover` via `payable(p.holder).transfer(p.cover)` and only then sets `p.paid = true` (source: WeatherCover.sol, lines 44–46).

INFERENCE: The transfer-before-update ordering means a reentrant claim through a holder contract could attempt a second withdrawal before the paid flag is set, though the `require(!p.paid)` guard and the 2300-gas stipend of `transfer` limit what a reentrant call can do (source: WeatherCover.sol, lines 43–46).

UNKNOWN: Whether `transfer` of `p.cover` succeeds depends on the contract's actual ETH balance at runtime, which is not visible from the source; a payout larger than available balance reverts and rolls back the state change (source: WeatherCover.sol, line 45; no runtime balance data supplied).

UNKNOWN: The gas cost and success of `withdraw` for arbitrary `amount` cannot be established from source alone because it depends on the admin's balance and the contract's balance at call time (source: WeatherCover.sol, lines 53–55; no runtime state supplied).

OBSERVATION: `report` overwrites `rainfallMm[day]` and sets `reported[day] = true` with no arithmetic, no division, and no precision loss (source: WeatherCover.sol, lines 39–41).

UNKNOWN: Whether a day can be reported multiple times with changing values, and whether that changes claim outcomes, depends on the order of calls and the reporter's behavior at runtime, which the source alone does not determine (source: WeatherCover.sol, lines 39–41; no call sequence supplied).

## Limits
This angle covers only arithmetic, rounding, precision, division by zero, and the flow of numbers from input to balance. It does not cover access control, authorization, reentrancy exploitability beyond the transfer ordering, event emission, or the unbounded policies array; those belong to other specialists. No division or modulo exists in the contract, so division-by-zero is not applicable.
