# findings-permissions.md

## findings

OBSERVATION: SeedLease.sol line 1 declares the contract under SPDX MIT and pragma 0.8.24; the listing contains exactly one contract, SeedLease, with no inherited access-control base contract. (source: SeedLease.sol line 1)

OBSERVATION: SeedLease.sol line 14 defines the Lease struct with fields lender, borrower, days_, dueBy, deposit, borrowed, closed; there is no owner, admin, or role registry anywhere in the contract. (source: SeedLease.sol line 14)

OBSERVATION: SeedLease.sol line 20 defines mapping(uint256 => Lease) public leases and line 21 defines uint256 public leaseCount; both are public state with no access modifier restricting who may read them. (source: SeedLease.sol lines 20-21)

OBSERVATION: SeedLease.sol lines 23-31 define list(): require(deposit > 0), id = ++leaseCount, leases[id] = Lease(msg.sender, address(0), days_, 0, deposit, false, false); any caller may list, becoming lender, with borrower address(0). (source: SeedLease.sol lines 23-31)

OBSERVATION: SeedLease.sol lines 33-40 define borrow(): require(l.lender != address(0)), require(!l.borrowed && !l.closed), require(msg.value == l.deposit), then sets l.borrower = msg.sender, l.borrowed = true, l.dueBy = uint64(block.timestamp) + l.days_ * 1 days; any caller with matching value may borrow, becoming borrower. (source: SeedLease.sol lines 33-40)

OBSERVATION: SeedLease.sol lines 42-49 define confirmReturn(): require(msg.sender == l.lender), require(l.borrowed), then calls l.borrower.call{value: l.deposit}("") before setting l.closed = true; only the current lender may call. (source: SeedLease.sol lines 42-49)

OBSERVATION: SeedLease.sol lines 51-58 define keepDeposit(): require(msg.sender == l.lender), require(l.borrowed), require(block.timestamp >= l.dueBy), then calls l.lender.call{value: l.deposit}("") before setting l.closed = true; only the current lender may call. (source: SeedLease.sol lines 51-58)

OBSERVATION: SeedLease.sol lines 60-65 define withdraw(): require(msg.sender == l.lender), require(!l.borrowed), then sets l.closed = true; only the current lender may call, and only on an unborrowed listing. (source: SeedLease.sol lines 60-65)

OBSERVATION: SeedLease.sol lines 67-71 define changeLender(): require(msg.sender == l.lender || msg.sender == l.borrower), then l.lender = newLender; either the current lender or the current borrower may change the lender to any address, including address(0). (source: SeedLease.sol lines 67-71)

OBSERVATION: SeedLease.sol lines 73-77 define changeBorrower(): require(msg.sender == l.borrower), then l.borrower = newBorrower; only the current borrower may call, and may set any address including address(0). (source: SeedLease.sol lines 73-77)

INFERENCE: The contract has no owner role and no role registry; authorization is entirely field-based on Lease.lender and Lease.borrower, so whoever currently holds either field controls the corresponding gated paths. (source: SeedLease.sol lines 14, 23-77)

INFERENCE: changeLender at line 67 allows the borrower to set themselves as lender, after which they satisfy msg.sender == l.lender for confirmReturn and keepDeposit, giving the borrower authority over both settlement paths on a lease they borrowed. (source: SeedLease.sol lines 67-71, 42-49, 51-58)

INFERENCE: changeLender at line 67 and changeBorrower at line 73 accept address(0) with no require(newLender != address(0)) or require(newBorrower != address(0)), which can strand a lease by making its lender or borrower the zero address, after which lender-gated calls fail and borrower-gated calls can only be made from address(0) (impossible for an EOA). (source: SeedLease.sol lines 67-71, 73-77)

INFERENCE: list at line 23 has no caller restriction, so any account can create a listing and become its lender; there is no whitelist, registration, or fee gate beyond deposit > 0. (source: SeedLease.sol lines 23-31)

INFERENCE: borrow at line 33 has no caller restriction beyond value matching, so any account can become borrower of an available listing; there is no borrower allowlist or reputation check. (source: SeedLease.sol lines 33-40)

INFERENCE: confirmReturn and keepDeposit at lines 42-58 gate on msg.sender == l.lender only; there is no additional check that the caller is the original lender versus a reassigned lender, so a borrower who changed the lender to themselves can settle. (source: SeedLease.sol lines 42-49, 51-58, 67-71)

INFERENCE: withdraw at lines 60-65 gates on msg.sender == l.lender and require(!l.borrowed); a lender can withdraw an unborrowed listing, but there is no path for a lender to reclaim a listing after it has been borrowed and closed except through confirmReturn or keepDeposit. (source: SeedLease.sol lines 60-65)

INFERENCE: changeBorrower at line 73 lets the borrower transfer borrower status to any address; the new borrower then satisfies msg.sender == l.borrower for changeBorrower (re-assigning again) but not for confirmReturn/keepDeposit (lender-only) or withdraw (lender-only). (source: SeedLease.sol lines 73-77, 42-49, 51-58, 60-65)

INFERENCE: There is no function that allows a non-lender, non-borrower third party to mutate a lease; all state-changing functions require msg.sender to equal l.lender and/or l.borrower. (source: SeedLease.sol lines 23-77)

INFERENCE: Because changeLender can be called by the borrower and can set newLender = msg.sender (the borrower), the borrower can escalate to lender and then call keepDeposit once block.timestamp >= l.dueBy, extracting the deposit without ever returning the packet. (source: SeedLease.sol lines 67-71, 51-58)

INFERENCE: Because changeLender can be called by the borrower and can set newLender = msg.sender, the borrower can also call confirmReturn and receive the refund themselves, effectively self-settling a borrowed lease. (source: SeedLease.sol lines 67-71, 42-49)

INFERENCE: Setting lender to address(0) via changeLender makes confirmReturn, keepDeposit, and withdraw permanently unreachable for that lease (no EOA can sign as address(0)), while changeBorrower remains callable by the current borrower. (source: SeedLease.sol lines 67-71, 42-49, 51-58, 60-65)

INFERENCE: Setting borrower to address(0) via changeBorrower makes changeBorrower itself unreachable (msg.sender == address(0) impossible) and leaves confirmReturn/keepDeposit sending to address(0) if called by the lender before closed is set, with the ETH likely unrecoverable. (source: SeedLease.sol lines 73-77, 42-49, 51-58)

## limits

UNKNOWN: Whether any external contract or off-chain system relies on Lease.lender or Lease.borrower being non-zero could not be established, because the listing contains only SeedLease.sol and no caller contracts or integration code. (source: SeedLease.sol lines 14-77; no other files supplied)

UNKNOWN: Whether the borrower can actually execute changeLender to themselves and then keepDeposit in a single atomic sequence depends on runtime call costs and gas, which could not be established from source alone. (source: SeedLease.sol lines 67-71, 51-58)

UNKNOWN: Whether address(0) can ever be the msg.sender of a transaction on the target chain could not be established from the Solidity source; this affects whether an address(0) borrower can ever call changeBorrower. (source: SeedLease.sol line 73; chain behavior outside the listing)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)