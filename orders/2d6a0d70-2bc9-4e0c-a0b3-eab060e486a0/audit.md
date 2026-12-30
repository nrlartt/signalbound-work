# Security Audit: DawnBasketRescue

## Scope
OBSERVATION: The reviewed artifact is the supplied Solidity source for `DawnBasketRescue` (pragma 0.8.24) containing `schedule`, `reserve`, `cancel`, `refund`, `payPilot`, and `redeem`. (source: supplied source, DawnBasketRescue.sol, lines 1-53)
UNKNOWN: No reviewed runtime proof record matching this source was provided. (source: task evidence policy; no proof catalogue record supplied)

## Findings (ranked worst first)

### 1. Pilot payment updates state after external call
OBSERVATION: `payPilot` computes `amount = uint256(x.sold) * x.fare`, calls `payable(x.pilot).call{value: amount}("")`, then sets `x.sold = 0`. (source: DawnBasketRescue.sol, lines 39-46)
INFERENCE: Because `sold` is cleared after the external call, a pilot-controlled recipient could reenter while `sold` is still nonzero; this is a source-level hypothesis, not a confirmed drain. (source: DawnBasketRescue.sol, lines 42-45)
UNKNOWN: Whether reentrancy is reachable or harmful under deployed conditions is not established. (source: supplied source only; no reviewed proof record or execution trace)

### 2. Refund credits vouchers without consuming tickets
OBSERVATION: `refund` requires `x.cancelled` and adds `uint256(tickets[t][msg.sender]) * x.fare` to `vouchers[msg.sender]` without reducing `tickets[t][msg.sender]` or recording a refund. (source: DawnBasketRescue.sol, lines 33-37)
INFERENCE: Repeated `refund` calls for the same cancelled trip may increase voucher accounting more than once; this is an accounting-inconsistency hypothesis. (source: DawnBasketRescue.sol, lines 35-36)
UNKNOWN: Whether such accounting can exceed contract-held ETH in any reachable state is not established. (source: supplied source only; no balance model or reviewed proof record)

### 3. Cancellation authorization includes `tx.origin`
OBSERVATION: `cancel` authorizes when `msg.sender == x.pilot || msg.sender == dispatcher || tx.origin == dispatcher`. (source: DawnBasketRescue.sol, lines 27-31)
INFERENCE: The `tx.origin == dispatcher` branch allows any call path originated by the dispatcher EOA to satisfy authorization, which is weaker than direct-caller-only control. (source: DawnBasketRescue.sol, line 29)
UNKNOWN: The intended authorization model beyond the brief's stated roles is not established. (source: paid brief; no formal authorization specification)

### 4. Cancellation and pilot payment can conflict
OBSERVATION: `cancel` sets `x.cancelled = true` with no departure/payment-state guard, while `payPilot` sends `x.sold * x.fare` and then zeroes `x.sold` without recording payment. (source: DawnBasketRescue.sol, lines 27-31, 39-46)
INFERENCE: A sequence where payment and cancellation both occur could create conflicting obligations (pilot paid and ticket holders still able to claim refunds), an accounting-conflict hypothesis. (source: DawnBasketRescue.sol, lines 30, 36, 42-45)
UNKNOWN: Whether operational controls prevent this sequence is not established. (source: supplied source and brief only; no operational controls or reviewed proof record)

### 5. Redemption uses fixed-gas `transfer`
OBSERVATION: `redeem` sets `vouchers[msg.sender] = 0` then calls `payable(msg.sender).transfer(v)`. (source: DawnBasketRescue.sol, lines 48-52)
INFERENCE: `transfer` forwards 2300 gas and reverts on failure; a recipient requiring more gas would be unable to redeem, though the revert rolls back state under Solidity 0.8. (source: DawnBasketRescue.sol, lines 50-51)
UNKNOWN: Whether any intended recipient is a contract requiring more than 2300 gas is not established. (source: supplied source only; no recipient requirements)

## What Could Not Be Checked
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No compilation, deployment, fuzzing, symbolic execution, or runtime testing was performed. (source: review limited to supplied source text)
UNKNOWN: Contract ETH solvency across all trip/refund states and real deployment parameters were not checked. (source: no deployment state, balance data, or transaction history provided)
