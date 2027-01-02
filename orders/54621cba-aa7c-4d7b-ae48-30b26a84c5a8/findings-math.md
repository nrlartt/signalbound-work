# Math findings

## findings

OBSERVATION: `liquidate` computes `seizeEth = (repayUsd * (10000 + liquidationBonusBps)) / (price * 10000)`, which performs integer division by `price * 10000`. (source: MarginVaultLite.sol, line 47)
INFERENCE: If `price` is `0`, this expression divides by zero and the EVM reverts; under Solidity 0.8.24 checked arithmetic there is no wraparound, but the liquidation path has no defined numeric result in that oracle state. (source: MarginVaultLite.sol, lines 2, 44, 47)
UNKNOWN: Whether `oracle.latestPrice()` can return `0` in a deployed oracle is not established. (source: supplied MarginVaultLite.sol only; no oracle implementation or runtime proof provided)

OBSERVATION: `liquidate` computes `seizeEth` with integer division and then reduces balances with `debtUsd[user] -= repayUsd` and `collateralEth[user] -= seizeEth`. (source: MarginVaultLite.sol, lines 47-49)
INFERENCE: Integer division truncates `seizeEth` downward, so the full `repayUsd` is removed from debt while collateral seized may be less than the exact proportional amount; this is a source-visible rounding effect, not a proven exploit. (source: MarginVaultLite.sol, lines 47-49)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `liquidate` subtracts `collateralEth[user] -= seizeEth` without an explicit `seizeEth <= collateralEth[user]` guard, and it subtracts `debtUsd[user] -= repayUsd` without an explicit `repayUsd <= debtUsd[user]` guard. (source: MarginVaultLite.sol, lines 48-49)
INFERENCE: In Solidity 0.8.24, these subtractions use checked arithmetic and revert on underflow rather than wrapping; an oversized repayment or computed seizure can therefore fail the transaction, but no wraparound is implied by the absence of manual guards. (source: MarginVaultLite.sol, lines 2, 48-49)

OBSERVATION: `borrowUsd`, `withdrawCollateral`, and `liquidate` compute `maxBorrow` as `(collateralEth[...] * price * collateralFactorBps) / 10000` using integer multiplication and division. (source: MarginVaultLite.sol, lines 28, 39, 45)
INFERENCE: Integer division truncates fractional borrow capacity downward, making the limit conservative by less than one unit where truncation occurs; the intermediate multiplication `collateralEth[...] * price * collateralFactorBps` is also subject to Solidity 0.8.24 checked overflow and would revert on overflow rather than wrap. (source: MarginVaultLite.sol, lines 2, 28, 39, 45)

OBSERVATION: `withdrawCollateral` checks `require(collateralEth[msg.sender] >= ethAmount, "insufficient")`, sends ETH with `msg.sender.call{value: ethAmount}("")`, then performs `collateralEth[msg.sender] -= ethAmount` and rechecks health. (source: MarginVaultLite.sol, lines 34-40)
INFERENCE: The collateral value travels from input `ethAmount` to storage only after the external call; this is an observed state-update ordering. From the arithmetic/0.8-checked perspective, a repeated subtraction on unwind would require the prior balance to still support it and would revert on underflow if not, but no executable trace was reviewed. (source: MarginVaultLite.sol, lines 34-40)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: The contract uses raw `uint256` values for `collateralEth` (wei-denominated by `msg.value`), `debtUsd` (`usdAmount`/`repayUsd`), and `price` (`oracle.latestPrice()`), and combines them directly in `maxBorrow` and `seizeEth` formulas. (source: MarginVaultLite.sol, lines 22-23, 27-30, 44-49)
INFERENCE: Arithmetic correctness depends on an unstated unit convention (for example, price decimals relative to ETH wei and USD units); a unit mismatch would change computed borrow limits and seizure amounts, but the required convention cannot be confirmed from this contract alone. (source: MarginVaultLite.sol, lines 11-14, 27-30, 44-49)

## limits

UNKNOWN: The unit/decimal convention for `oracle.latestPrice()`, `debtUsd`, and `collateralEth` was not established because no oracle implementation, tests, or deployment configuration were supplied. (source: supplied MarginVaultLite.sol only)
UNKNOWN: Whether `oracle.latestPrice()` can return zero, stale, or extreme values was not established because only the `IPriceOracle` interface is visible. (source: supplied MarginVaultLite.sol, lines 4-6, 27, 38, 44)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitation or safety claim is made beyond source observations. (source: supplied source and limited proof catalogue; no matching reviewed proof record)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
