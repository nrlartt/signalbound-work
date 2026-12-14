# WeatherCover Audit

## Summary
This audit merges four specialist reviews of WeatherCover (Solidity 0.8.24). Findings are ranked worst first, each with a source line, why it matters, and what could not be checked.

## Findings

OBSERVATION: `buy` validates premium with `msg.value * 10 >= cover`, which is exact integer multiplication with no rounding or division; a 10% premium means cover can be at most ten times msg.value, and any remainder is simply truncated by the comparison (source: WeatherCover.sol, line 33).

OBSERVATION: `buy` checks `cover <= address(this).balance - reserved` before increasing reserved; the subtraction is checked and reverts if reserved exceeds the current balance (source: WeatherCover.sol, line 34).

OBSERVATION: `claim` pays `p.cover` via `payable(p.holder).transfer(p.cover)` and only then sets `p.paid = true` (source: WeatherCover.sol, lines 44–46).

OBSERVATION: `reserved` is only ever increased in `buy` and is never decreased by `claim` or any other function, so the capacity check grows stricter over time and can permanently block new policies even after payouts or expirations (source: WeatherCover.sol, lines 34–37).

OBSERVATION: `withdraw` lets the admin pull any `amount` from the contract balance without checking that reserved funds backing open policies remain, so the admin can withdraw reserved capital backing open policies (source: WeatherCover.sol, lines 53–55).

OBSERVATION: `report` overwrites `rainfallMm[day]` and sets `reported[day] = true` with no time lock, no previous-value check, and no event emitted, so the reporter can rewrite a day's rainfall after the fact without any on-chain notice (source: WeatherCover.sol, lines 39–41).

INFERENCE: Because `buy` requires `msg.value * 10 >= cover`, the premium is exactly 10 percent of cover with no pricing by risk, and any account can pay it (source: WeatherCover.sol, line 38; findings-economics.md).

INFERENCE: Because `claim` has no holder check, a non-holder can trigger a payout to `p.holder` for a policy they do not own (source: WeatherCover.sol, lines 52–60; findings-permissions.md).

UNKNOWN: Whether a day can be reported multiple times with changing values, and whether that changes claim outcomes, depends on the order of calls and the reporter's behavior at runtime, which the source alone does not determine (source: WeatherCover.sol, lines 39–41; no call sequence supplied).

## Limits
This audit covers only the supplied source code. It does not cover off-chain governance, intended pricing policy, intended expiry semantics, or recipient contract gas requirements, because none of those are present in the supplied source. No division or modulo exists in the contract, so division-by-zero is not applicable.