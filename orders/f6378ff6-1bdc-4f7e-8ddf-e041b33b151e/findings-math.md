# Math findings

## findings

OBSERVATION: `deposit()` computes `minted = totalShares == 0 ? msg.value : (msg.value * totalShares) / assetsBefore;` using `msg.value` as the input amount. (source: YieldRouterVault.sol lines 27-30)
INFERENCE: When `totalShares != 0`, the mint formula uses integer division and rounds down, so a nonzero `msg.value` can produce `minted == 0` when `msg.value * totalShares < assetsBefore`. (source: YieldRouterVault.sol line 30)

OBSERVATION: After mint computation, `deposit()` adds `minted` to `shares[msg.sender]` and to `totalShares` without changing the already-received `msg.value`. (source: YieldRouterVault.sol lines 31-33)
UNKNOWN: Whether a zero-mint deposit outcome has any broader impact is not established. (source: supplied source only; no reviewed proof record or executable trace)

OBSERVATION: `withdraw()` computes `payout = (shareAmount * totalAssets()) / totalShares;` and uses `shareAmount` from caller input. (source: YieldRouterVault.sol lines 35-37)
INFERENCE: The withdrawal payout uses integer division and rounds down, so `payout` can be less than the exact proportional asset amount represented by `shareAmount`. (source: YieldRouterVault.sol line 37)

OBSERVATION: `withdraw()` requires `shares[msg.sender] >= shareAmount` but does not require `shareAmount > 0` before dividing by `totalShares`. (source: YieldRouterVault.sol lines 36-37)
INFERENCE: When `totalShares == 0`, a call with `shareAmount == 0` satisfies the share comparison and reaches division by zero, which causes a checked-arithmetic revert under Solidity 0.8.24. (source: YieldRouterVault.sol lines 2, 36-37)

OBSERVATION: `deposit()` divides by `assetsBefore` when `totalShares != 0`, and `assetsBefore` is obtained from `totalAssets() = address(this).balance + strategy.totalManaged()`. (source: YieldRouterVault.sol lines 23-25, 29-30)
INFERENCE: If `totalShares != 0` and `assetsBefore == 0`, the deposit path reaches division by zero and reverts under checked arithmetic. (source: YieldRouterVault.sol lines 2, 23-25, 30)

OBSERVATION: `withdraw()` sends `payout` via `msg.sender.call{value: payout}("")`, then subtracts `shareAmount` from `shares[msg.sender]` and `totalShares`. (source: YieldRouterVault.sol lines 41-44)
INFERENCE: The arithmetic state updates for shares occur after the external ETH transfer call; the arithmetic itself is subtraction of previously checked/derived values under checked arithmetic. (source: YieldRouterVault.sol lines 36-44)

OBSERVATION: `harvest()` computes `gain = current - lastReportedAssets` only when `current > lastReportedAssets`, then computes `fee = (gain * performanceFeeBps) / 10000`. (source: YieldRouterVault.sol lines 47-52)
OBSERVATION: `performanceFeeBps` is initialized to `1000` and there is no cap or assignment shown elsewhere in the contract. (source: YieldRouterVault.sol line 12)
INFERENCE: The fee calculation uses integer division and rounds down, leaving any fractional remainder untransferred by this formula. (source: YieldRouterVault.sol line 51)
INFERENCE: Because `performanceFeeBps` is not bounded in the shown code, the multiplication `gain * performanceFeeBps` and resulting `fee` can be larger than `gain` if the value were greater than 10000; under Solidity 0.8.24, oversized arithmetic or an insufficient balance transfer would revert rather than wrap. (source: YieldRouterVault.sol lines 2, 12, 51-54)

OBSERVATION: The contract declares `pragma solidity ^0.8.24` and contains no `unchecked` blocks. (source: YieldRouterVault.sol line 2; full file review)
INFERENCE: Multiplication, division, addition, and subtraction in the shown functions use checked arithmetic, so overflow/underflow/division-by-zero revert rather than silently wrapping. (source: YieldRouterVault.sol lines 2, 30, 32-33, 37, 43-44, 50-51)

## limits

UNKNOWN: Whether `strategy.totalManaged()` can return a value that makes `totalAssets()` mathematically inconsistent with assets actually recoverable by this contract is not established from this source. (source: YieldRouterVault.sol lines 23-25; IStrategy implementation not provided)
UNKNOWN: Whether rounding-down behavior in `deposit()` or `withdraw()` causes user-visible loss in specific sequences is not established. (source: YieldRouterVault.sol lines 30, 37; no executable trace or reviewed proof record)
UNKNOWN: Whether `harvest()` can compute a `fee` greater than the contract's available ETH balance in any reachable state is not established. (source: YieldRouterVault.sol lines 23-25, 47-54; no strategy implementation or state trace)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
