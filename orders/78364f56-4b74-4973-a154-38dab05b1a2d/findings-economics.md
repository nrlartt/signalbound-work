# Economics findings

## findings

OBSERVATION: `tip()` credits the manager with a fee (`owed[manager] += fee`) and increases `totalTips` by `msg.value - fee`, while the contract receives the full `msg.value` as ETH. (source: PavilionGuidePool.sol lines 26-30)
OBSERVATION: `settleAll()` iterates all listed guides, increases each guide's `owed[g]` by `(totalTips / totalShifts) * shifts[g]`, sets each guide's `shifts[g]` to 0, and sets `totalShifts` to 0, but it does not reduce or reset `totalTips`. (source: PavilionGuidePool.sol lines 32-40)
OBSERVATION: `settleAll()` is externally callable with no access control check in its body. (source: PavilionGuidePool.sol line 32)
INFERENCE: Because `totalTips` is left unchanged after `settleAll()` while guide shifts are cleared, the contract's recorded tip-allocation state can be reapplied in later settlements if new shifts are logged, creating a source-observed risk that aggregate `owed` obligations grow faster than corresponding tip ETH held; this is an unresolved accounting hypothesis, not a verified drain. (source: PavilionGuidePool.sol lines 26-30, 32-40)
OBSERVATION: `cashOut()` reads `owed[msg.sender]`, requires it is non-zero, sends that amount via `call{value: amt}("")`, requires send success, then sets `owed[msg.sender]` to 0. (source: PavilionGuidePool.sol lines 42-48)
INFERENCE: If aggregate recorded `owed` ever exceeds the contract's ETH balance, `cashOut()` payments are limited by available balance and would revert on failed transfer, so the economic outcome depends on actual balances and call sequence and cannot be confirmed from source alone. (source: PavilionGuidePool.sol lines 26-30, 32-48)
OBSERVATION: The contract has no explicit accounting invariant or function that reconciles total owed obligations against `address(this).balance`. (source: PavilionGuidePool.sol lines 6-49)

## limits

UNKNOWN: Whether repeated or interleaved calls to `logShifts()`, `tip()`, and `settleAll()` can produce an actual over-obligation state in deployed operation could not be established from source alone. (source: PavilionGuidePool.sol lines 20-40; no tests, deployment context, or execution trace provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: The intended business rule for when `totalTips` should be reset or carried over after settlement could not be established. (source: supplied source only; no specification provided)
