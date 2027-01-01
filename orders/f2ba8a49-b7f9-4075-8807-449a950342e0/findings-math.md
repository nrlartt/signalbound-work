# Math Findings — CollateralBridgeVault.sol

## Findings

### 1. Locked ledger is one-way; release/withdraw amounts are not arithmetically tied to locked balance (highest)
OBSERVATION: `lockForBridge` computes `fee = (msg.value * feeBps) / 10000` and credits `locked[msg.sender] += (msg.value - fee)` when `msg.value > 0`. (source: CollateralBridgeVault.sol lines 15-19)
OBSERVATION: `releaseFromBridge` accepts an arbitrary `amount` parameter and transfers `amount` to `recipient` via `recipient.call{value: amount}("")`, without reading or decrementing `locked` or any other accounting mapping. (source: CollateralBridgeVault.sol lines 22, 34-36)
OBSERVATION: `emergencyWithdraw` transfers `address(this).balance` to `to` via `to.call{value: address(this).balance}("")`, without reading or decrementing `locked`. (source: CollateralBridgeVault.sol lines 43-47)
OBSERVATION: The contract has no other state variable that tracks total locked liabilities, total fees, or released amounts; the only balance-like accounting mapping is `locked`. (source: CollateralBridgeVault.sol lines 5-9, 15-47)
INFERENCE: The numeric path from deposit input (`msg.value`) to the `locked` ledger is additive-only, while output amounts in `releaseFromBridge` and `emergencyWithdraw` are determined by independent inputs/state (`amount`, `address(this).balance`), so there is no on-chain arithmetic conservation invariant linking credited locked units to releaseable units. (source: CollateralBridgeVault.sol lines 15-19, 22, 34-36, 43-47)
UNKNOWN: Whether off-chain relayer/signing policy constrains `amount` values to match locked accounting is not established. (source: CollateralBridgeVault.sol lines 22-36; no off-chain relayer logic or policy provided)

### 2. Fee calculation rounds down to zero for small deposits
OBSERVATION: `feeBps` is initialized to `20` and fee is computed as `uint256 fee = (msg.value * feeBps) / 10000;` using integer arithmetic. (source: CollateralBridgeVault.sol lines 7, 17)
OBSERVATION: The credited amount is `msg.value - fee`, so when `fee` is zero the full `msg.value` is added to `locked[msg.sender]`. (source: CollateralBridgeVault.sol line 18)
INFERENCE: For `msg.value` values where `msg.value * 20 < 10000` (i.e., `msg.value` between 1 and 499 wei), integer division produces `fee == 0`, causing the formula to retain no fee and credit the entire deposit to `locked`. (source: CollateralBridgeVault.sol lines 7, 17-18)
OBSERVATION: The multiplication `msg.value * feeBps` and subtraction `msg.value - fee` execute under Solidity 0.8.24 checked arithmetic (no `unchecked` block). (source: CollateralBridgeVault.sol lines 2, 17-18)

### 3. Division-by-zero and overflow/underflow behavior (checked)
OBSERVATION: The only division operation is `(msg.value * feeBps) / 10000` with a constant denominator of `10000`. (source: CollateralBridgeVault.sol line 17)
INFERENCE: Division by zero cannot occur from this expression because the denominator is a non-zero compile-time constant. (source: CollateralBridgeVault.sol line 17)
OBSERVATION: Under Solidity 0.8.24, arithmetic overflow/underflow reverts unless inside `unchecked`; no `unchecked` blocks are present in the contract. (source: CollateralBridgeVault.sol lines 2, 15-47)
INFERENCE: If `msg.value * feeBps` exceeds `type(uint256).max`, or if `locked[msg.sender] + (msg.value - fee)` overflows, the call will revert rather than wrap. (source: CollateralBridgeVault.sol lines 2, 17-18)
UNKNOWN: Whether any realistic deployment or caller can reach the `msg.value * feeBps` multiplication overflow boundary is not established from the supplied source alone. (source: CollateralBridgeVault.sol lines 7, 17; no deployment/value-range constraints provided)

## Limits
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploit or safety claim is established by execution evidence. (source: semantic evidence policy in brief; no matching reviewed proof record provided)
UNKNOWN: Cross-chain/accounting correctness of `amount`, `srcChainId`, `msgNonce`, and signature semantics was not evaluated because it is outside the math angle. (source: CollateralBridgeVault.sol lines 22-36; angle limited to arithmetic/rounding/precision/value travel)
UNKNOWN: Permission and reentrancy implications of the value-transfer paths were not evaluated because they belong to other specialist angles. (source: CollateralBridgeVault.sol lines 34-47; angle limited to arithmetic/rounding/precision/value travel)
