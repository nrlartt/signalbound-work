# findings-reentrancy.md

# Reentrancy and call-ordering review

## findings

OBSERVATION: `redeem()` at HorseShares.sol:62-67 sends ETH to `msg.sender` via `call{value: amount}` before zeroing `shares[msg.sender]` at line 66, so a receiving contract can re-enter `redeem()` while its share balance is still non-zero and receive a second payout for the same shares. (source: HorseShares.sol:62-67)

OBSERVATION: `redeem()` at HorseShares.sol:62-67 pays `amount` from the contract's whole balance via `msg.sender.call{value: amount}` rather than from a locked escrow, so a re-entrant call can draw on funds intended for other holders while `soldOut` remains true. (source: HorseShares.sol:62-67)

OBSERVATION: `makeOffer()` at HorseShares.sol:38-41 refunds the previous bidder with `payable(bidder).transfer(offer)` before assigning the new bidder at line 42, so a reverting refund (e.g. to a contract without a payable fallback) blocks every subsequent new offer. (source: HorseShares.sol:38-41)

OBSERVATION: `cancelOffer()` at HorseShares.sol:72-76 refunds `offer` to `bidder` with `transfer` before zeroing `offer` and `bidder` at lines 75-76, so a re-entrant or repeated call while state is still live can attempt a second refund of the same offer. (source: HorseShares.sol:72-76)

INFERENCE: The send-before-zero pattern in `redeem()` (HorseShares.sol:62-67) is a classic reentrancy vector: because Solidity 0.8.24 checked arithmetic does not wrap, a second `redeem()` would compute a positive `amount` from the still-nonzero share balance and transfer again, only rolling back if the contract balance is exhausted. (source: HorseShares.sol:62-67; HorseShares.sol:62-67)

INFERENCE: Because `redeem()` pays from the whole contract balance (HorseShares.sol:64) and does not lock per-holder entitlement before the external call, a re-entrant receiver can claim funds belonging to other holders before their own `redeem()` runs. (source: HorseShares.sol:62-67)

INFERENCE: `cancelOffer()` (HorseShares.sol:72-76) refunds before clearing state, so a malicious bidder contract that re-enters `cancelOffer()` during its `transfer` fallback could attempt to double-collect the same offer until the contract balance is exhausted. (source: HorseShares.sol:72-76)

INFERENCE: `makeOffer()` (HorseShares.sol:38-41) ordering means a single reverting refund to a prior bidder denial-of-service attacks all future offers, since the require at line 38 (`!soldOut`) and line 39 (`msg.value > offer`) cannot be satisfied by a new offer while the old refund reverts. (source: HorseShares.sol:38-41)

UNKNOWN: Whether a re-entrant `redeem()` call can actually execute a second time depends on the receiver contract's fallback behavior and gas, neither of which is visible in the supplied source. (source: HorseShares.sol:62-67; no receiver contract supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: I could not check whether any holder contract re-enters `redeem()` or `cancelOffer()` during an ETH transfer, because no receiver or holder contract source was supplied. (source: HorseShares.sol:62-67, HorseShares.sol:72-76; no external contract files provided)

UNKNOWN: I could not check the actual contract balance at the time `redeem()` runs, so whether a second re-entrant payout would succeed or revert on insufficient balance cannot be determined from source alone. (source: HorseShares.sol:62-67; no runtime state available)

UNKNOWN: I could not check whether `transfer()` (HorseShares.sol:30-33) is used to move shares into a contract that then calls `accept()` or `redeem()`, because no off-chain or cross-contract call flow was supplied. (source: HorseShares.sol:30-33; no caller context provided)
