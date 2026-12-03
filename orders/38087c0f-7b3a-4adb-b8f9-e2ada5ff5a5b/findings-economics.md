# SeedLease economics specialist note

## findings

OBSERVATION: confirmReturn sends l.deposit to l.borrower before setting l.closed = true, so a borrower contract whose receive/fallback reverts blocks confirmReturn permanently while the lease remains borrowed and unclosed. (source: SeedLease listing, confirmReturn lines 72-78)

OBSERVATION: keepDeposit sends l.deposit to l.lender before setting l.closed = true, so a lender contract whose receive/fallback reverts blocks keepDeposit permanently while the lease remains borrowed, unclosed, and past dueBy. (source: SeedLease listing, keepDeposit lines 83-89)

OBSERVATION: confirmReturn and keepDeposit both set l.closed = true only after the external call succeeds, so either function can be called after the other or twice while the first payout is still pending, because neither function checks l.closed before paying out. (source: SeedLease listing, confirmReturn lines 72-78 and keepDeposit lines 83-89)

OBSERVATION: withdraw sets l.closed = true for an unborrowed listing but never transfers any ETH, so a lender who lists and withdraws without borrowing loses the deposit that was never escrowed to the contract; the contract balance does not increase on list. (source: SeedLease listing, withdraw lines 94-99 and list lines 50-56)

OBSERVATION: withdraw requires !l.borrowed but does not require !l.closed, so a lender can withdraw an already-closed lease (for example after confirmReturn or keepDeposit) and emit Withdrawn without moving any funds, leaving the lease in a doubly terminal state. (source: SeedLease listing, withdraw lines 94-99)

OBSERVATION: borrow does not require !l.closed, so a borrow can occur on a closed lease, overwriting l.borrower, re-setting l.borrowed = true, and re-computing l.dueBy on a lease that was already settled. (source: SeedLease listing, borrow lines 58-68)

OBSERVATION: changeLender is callable by l.borrower as well as l.lender, so a borrower can set themselves as lender and then call keepDeposit or confirmReturn to direct the deposit to themselves. (source: SeedLease listing, changeLender lines 104-108)

OBSERVATION: changeLender and changeBorrower accept address(0) with no zero-address check, so a lender or borrower can zero out the counterparty address and strand future settlement or payouts. (source: SeedLease listing, changeLender lines 104-108 and changeBorrower lines 110-114)

OBSERVATION: borrow computes l.dueBy = uint64(block.timestamp) + l.days_ * 1 days, which can overflow the uint64 cast for large days_ or near max uint64 timestamps, wrapping the due time into the past and making the lease immediately late. (source: SeedLease listing, borrow line 66)

OBSERVATION: days_ equal to 0 is permitted by list (only deposit > 0 is required), so a borrower can borrow with dueBy equal to block.timestamp and the lender can call keepDeposit in the same block. (source: SeedLease listing, list lines 50-56 and borrow line 66)

OBSERVATION: keepDeposit uses block.timestamp >= l.dueBy, so a keepDeposit at exactly dueBy is treated as late and pays the lender, while confirmReturn at exactly dueBy is treated as on time and refunds the borrower; both are valid at the boundary but represent opposite outcomes for the same instant. (source: SeedLease listing, keepDeposit line 85 and confirmReturn line 74)

OBSERVATION: The contract never receives ETH on list (no payable modifier and no deposit transfer), so the sum of live deposits is not backed by contract balance; a lender can call keepDeposit or confirmReturn and the payout depends on unrelated ETH already in the contract or fails entirely. (source: SeedLease listing, list lines 50-56, confirmReturn line 75, keepDeposit line 86)

OBSERVATION: list sets l.lender = msg.sender with no restriction, so address(0) can list a lease and later act as lender, though payouts to address(0) via call{value} effectively burn the ETH. (source: SeedLease listing, list line 53)

INFERENCE: A borrower can front-run settlement by calling changeLender(id, msg.sender) before the lender calls confirmReturn or keepDeposit, then call keepDeposit themselves once late and receive the deposit. (source: changeLender lines 104-108, keepDeposit lines 83-89)

INFERENCE: A borrower contract with a reverting receive function can block confirmReturn, trapping the lease in borrowed/unclosed state and preventing the lender from keeping the deposit after dueBy. (source: confirmReturn lines 72-78)

INFERENCE: Because list does not move ETH into the contract, keepDeposit and confirmReturn may revert on "send failed" when the contract holds insufficient ETH, or pay out ETH deposited by unrelated parties, breaking the deposit-backed accounting. (source: list lines 50-56, confirmReturn line 75, keepDeposit line 86)

UNKNOWN: Whether the uint64 overflow in borrow is reachable depends on the days_ values lenders actually supply and the block.timestamp range at deployment; no specific days_ value that triggers wrapping was established from the source alone. (source: borrow line 66)

UNKNOWN: Whether a reentrant borrower receive function can successfully re-enter confirmReturn or keepDeposit and extract additional ETH depends on the contract's balance at the time of the call, which is not established by the source because list does not deposit ETH. (source: confirmReturn lines 72-78, keepDeposit lines 83-89)

UNKNOWN: The final ETH balances of lender, borrower, and contract after any sequence of calls cannot be determined from the source alone because the contract never escrows deposits on list and may hold arbitrary unrelated ETH. (source: list lines 50-56)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

This note covers only the economics lane: who can take what, when, and what a user loses when the logic is wrong. It does not cover reentrancy mechanics beyond payout ordering, authority beyond changeLender/changeBorrower zero-address and borrower-as-lender, arithmetic beyond the uint64 cast and days_=0 window, or settlement mechanics beyond payout-before-closed and withdraw ignoring closed leases. Those lanes belong to other specialists.
