# MirrorSeasonTicketPool Audit

## Scope
OBSERVATION: This audit reviews only the supplied Solidity source for `MirrorSeasonTicketPool` (pragma ^0.8.24, lines 1-55) and four carried specialist notes. (source: supplied brief; supplied source lines 1-55; carried findings-permissions.md, findings-math.md, findings-economics.md, findings-control.md)
UNKNOWN: No compilation, test, deployment, runtime trace, or on-chain state review was performed. (source: supplied brief and carried notes; no execution artifacts provided)

## Ranked findings

### 1. Withdrawals not limited to non-refund balance (lines 50-54)
OBSERVATION: `withdrawProceeds(address payable to)` checks `msg.sender == curator` and sends `address(this).balance` via `to.call{value: address(this).balance}("")` with no refund-liability accounting. (source: supplied source lines 50-54; carried findings-math.md, findings-economics.md)
INFERENCE: The contract contains no source-visible reserve or accounting constraint tying withdrawals to obligations represented by queued refund entries. (source: supplied source lines 34-47, 50-54)

### 2. Unrestricted ticket price setter (lines 20-22)
OBSERVATION: `setTicketPrice(uint256 p)` is `external` and assigns `ticketPrice = p` with no access-control check. (source: supplied source lines 20-22; carried findings-permissions.md, findings-math.md, findings-economics.md)
INFERENCE: Any caller can change `ticketPrice`, which is used in purchase checks (`n * ticketPrice`) and refund amount calculation (`tickets[who] * ticketPrice`). (source: supplied source lines 20-22, 28, 38)

### 3. Push-refund loop reverts on failed recipient transfer (lines 34-42)
OBSERVATION: `processRefunds` loops over the queue, sets `queueHead++` and `tickets[who] = 0`, computes `amt = tickets[who_before_clear] * ticketPrice` via stored value read before clear is used in code order (`amt` at line 38, clear at line 39), then calls `who.call{value: amt}("")` and executes `require(ok, "refund failed")`. (source: supplied source lines 34-42; carried findings-control.md)
OBSERVATION: The state updates at lines 37-39 occur before the external call at line 40, and Solidity 0.8 reverts propagate on failed `require`. (source: supplied source lines 37-42; carried findings-control.md, findings-math.md)
INFERENCE: A failed recipient call makes the transaction revert, which rolls back that iteration's state changes under EVM revert semantics. (source: supplied source lines 35-42)

### 4. Overpayment accepted without excess refund (lines 25-31)
OBSERVATION: `buyTickets(uint256 n)` requires `msg.value >= n * ticketPrice` but records only `tickets[msg.sender] += n` and `sold += n`, with no excess-return path or per-buyer payment field. (source: supplied source lines 25-31; carried findings-math.md, findings-economics.md)
INFERENCE: Excess `msg.value` is not separately accounted for by visible buyer-level state in the supplied source. (source: supplied source lines 5-13, 25-31)

### 5. Duplicate refund requests can be enqueued (lines 45-48)
OBSERVATION: `requestRefund()` requires `tickets[msg.sender] > 0`, appends `msg.sender` to `refundQueue[queueTail++]`, and does not modify `tickets[msg.sender]` or `sold`. (source: supplied source lines 45-48; carried findings-control.md)
INFERENCE: The same address can be appended multiple times while its ticket balance remains nonzero, creating duplicate queue entries. (source: supplied source lines 35-42, 45-48)

### 6. Single-key curator control (lines 15-17, 50-54)
OBSERVATION: `curator` is assigned once in the constructor and is the only key checked by `withdrawProceeds`. (source: supplied source lines 15-17, 50-54; carried findings-permissions.md, findings-economics.md)
INFERENCE: No multisig, timelock, or curator-rotation mechanism is visible in the supplied source. (source: supplied source lines 15-17, 50-54)

## What could not be checked
UNKNOWN: Whether overpayment retention, public `processRefunds` access, or current-price refunds are intended behavior could not be established. (source: supplied source lines 25-31, 34-42; no specification/tests provided)
UNKNOWN: Whether the curator is trusted or protected by off-chain/multisig controls could not be established. (source: supplied source lines 15-17, 50-54; no deployment/governance docs provided)
UNKNOWN: Reachability of arithmetic overflow under realistic inputs/gas and gas behavior for large `count` were not evaluated. (source: supplied source lines 25-42; no execution/gas analysis)
UNKNOWN: A concrete harmful reentrancy path was not established from source review alone. (source: supplied source lines 34-55; no reviewed runtime proof)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
