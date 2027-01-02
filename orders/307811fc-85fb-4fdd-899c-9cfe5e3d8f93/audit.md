# Independent Security Review: SimpleEscrowSwap.sol

## Scope
OBSERVATION: The reviewed artifact is the Solidity 0.8.24 contract `SimpleEscrowSwap.sol` supplied in the brief; no other files, deployment, tests, or runtime context were provided. (source: paid brief; SimpleEscrowSwap.sol lines 1-50)
INFERENCE: This is a source-only review; no exploit, drain, or safety outcome is established. (source: OBSERVATION above; no reviewed runtime proof record provided)

## Findings (worst first)

### 1. Unrestricted fee configuration can block or redirect settlement (High)
OBSERVATION: `setFeeBps(uint256 newBps)` is `external` with no access control and assigns `feeBps = newBps` with no upper bound. (source: SimpleEscrowSwap.sol lines 47-49)
OBSERVATION: `confirmDelivery` computes `fee = (d.amount * feeBps) / 10000` and pays `d.amount - fee` to seller and `fee` to `feeRecipient`. (source: SimpleEscrowSwap.sol lines 31-35)
INFERENCE: Any caller can change `feeBps`; if `feeBps > 10000`, the `d.amount - fee` subtraction triggers checked-arithmetic revert in Solidity 0.8.24, blocking confirmation settlement; if `feeBps` is set very high but <= 10000, settlement value can be routed largely to `feeRecipient`. (source: SimpleEscrowSwap.sol lines 31-35, 47-49; Solidity 0.8 checked arithmetic)
INFERENCE: Remediation: restrict `setFeeBps` to an authorized owner/admin and enforce `newBps <=` a documented maximum. (source: SimpleEscrowSwap.sol lines 47-49)

### 2. External calls before state update create reentrancy/state-ordering risk (High)
OBSERVATION: `confirmDelivery` performs two external `.call` transfers to `d.seller` and `feeRecipient` before setting `d.settled = true`. (source: SimpleEscrowSwap.sol lines 31-36)
OBSERVATION: `refundExpired` performs an external `.call` to `d.buyer` before setting `d.settled = true`. (source: SimpleEscrowSwap.sol lines 42-45)
OBSERVATION: `confirmDelivery` has no `!d.settled` guard; `refundExpired` checks `!d.settled` before the call. (source: SimpleEscrowSwap.sol lines 27-45)
INFERENCE: Effects-after-interactions creates a source-level reentrancy/state-ordering hypothesis for repeated entry while `settled` is false; concrete completion/impact requires a reviewed trace. (source: SimpleEscrowSwap.sol lines 27-45)
INFERENCE: Remediation: apply checks-effects-interactions (`d.settled = true` before calls), add a reentrancy guard, and consider pull payments. (source: SimpleEscrowSwap.sol lines 31-45)

### 3. Confirmation missing settled/deadline guards (Medium)
OBSERVATION: `confirmDelivery` requires only `msg.sender == d.buyer` and does not require `!d.settled` or `block.timestamp <= d.deadline`. (source: SimpleEscrowSwap.sol lines 27-36)
OBSERVATION: `refundExpired` requires `block.timestamp > d.deadline` and `!d.settled`. (source: SimpleEscrowSwap.sol lines 38-41)
INFERENCE: The source allows buyer confirmation after expiry and does not block repeat confirmation calls at the guard level, creating state-machine/accounting ambiguity depending on intended rules and balances. (source: SimpleEscrowSwap.sol lines 27-45)
INFERENCE: Remediation: require `!d.settled`, require `d.buyer != address(0)`, and define/ enforce deadline behavior for confirmation. (source: SimpleEscrowSwap.sol lines 27-41)

### 4. Missing input validation on deal creation and constructor (Low)
OBSERVATION: `openDeal` stores `seller`, `msg.value`, and `deadline` without checking `seller != address(0)` or `deadline > block.timestamp`. (source: SimpleEscrowSwap.sol lines 21-25)
OBSERVATION: The constructor stores `_feeRecipient` without a zero-address check. (source: SimpleEscrowSwap.sol lines 17-19)
INFERENCE: Invalid addresses or already-expired deadlines can create deals that are hard to settle as intended, causing operational or fund-handling risk. (source: SimpleEscrowSwap.sol lines 17-25, 31-45)
INFERENCE: Remediation: validate non-zero addresses and require a future deadline. (source: SimpleEscrowSwap.sol lines 17-25)

### 5. Missing deal-existence checks (Low)
OBSERVATION: Neither `confirmDelivery` nor `refundExpired` checks that a deal exists (e.g., `d.buyer != address(0)` or `d.amount != 0`). (source: SimpleEscrowSwap.sol lines 27-45)
INFERENCE: Calls for nonexistent IDs have ambiguous lifecycle behavior and may revert or transfer zero values depending on recipients. (source: SimpleEscrowSwap.sol lines 27-45)
INFERENCE: Remediation: add explicit existence checks before settlement/refund actions. (source: SimpleEscrowSwap.sol lines 27-45)

## What could not be checked
UNKNOWN: No compilation, execution, deployment, fuzzing, or on-chain testing was performed. (source: this review process; source-only inspection of SimpleEscrowSwap.sol)
UNKNOWN: No reviewed runtime proof record matching this exact source was provided. (source: paid brief evidence policy; supplied materials)
UNKNOWN: The intended business rules for post-deadline confirmation, fee governance, and zero-value/nonexistent deal handling were not specified. (source: paid brief; SimpleEscrowSwap.sol lines 17-49)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
