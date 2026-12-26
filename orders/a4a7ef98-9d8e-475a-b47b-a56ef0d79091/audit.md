# Audit: AqueductEscrowDistributor

## Scope
OBSERVATION: The reviewed artifact is the `AqueductEscrowDistributor` Solidity source pasted in the brief (Solidity ^0.8.24), including `fundParcel`, `claimWithVoucher`, and `splitCredit`. (source: supplied brief source, lines 1-60)
UNKNOWN: No deployment address, compiler run, tests, transaction traces, or runtime environment were provided. (source: supplied brief only; no build/test/deployment artifacts)

## Findings (worst first)

### 1. External call before credit update in `claimWithVoucher`
OBSERVATION: `claimWithVoucher` checks `pendingCredit[recipient] >= amount`, then performs `recipient.call{value: amount}("")`, then subtracts `pendingCredit[recipient] -= amount` after the call succeeds. (source: AqueductEscrowDistributor.sol, lines 36-41)
INFERENCE: This call-before-update ordering is a reentrancy-risk pattern because recipient code runs while credit is not yet reduced; under Solidity 0.8 checked arithmetic, a repeated subtraction path would revert on underflow rather than silently wrap. (source: AqueductEscrowDistributor.sol, lines 36-41; Solidity ^0.8.24 declaration line 2)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 2. Unchecked fee transfer return value in `fundParcel`
OBSERVATION: `fundParcel` computes `fee`, credits `pendingCredit[beneficiary]` with `msg.value - fee`, then calls `feeSink.call{value: fee}("")` without checking the returned boolean. (source: AqueductEscrowDistributor.sol, lines 17-21)
INFERENCE: If the fee transfer fails, the function still completes and the beneficiary is credited while the fee is not confirmed delivered to `feeSink`, creating an accounting mismatch. (source: AqueductEscrowDistributor.sol, lines 19-21)
UNKNOWN: Whether `feeSink` is an EOA, a rejecting contract, or otherwise unable to receive ETH in the intended deployment is not established. (source: supplied brief source and constructor input only, lines 11-14)

### 3. Replayable voucher digest in `claimWithVoucher`
OBSERVATION: The signed digest is `keccak256(abi.encodePacked(recipient, amount))` and `usedVoucher` is keyed only by that digest; no nonce, chain ID, contract address, or deadline is included. (source: AqueductEscrowDistributor.sol, lines 31-37)
INFERENCE: The same signature data can be accepted by any deployment using the same steward and digest construction until that digest is marked used in that contract instance, making cross-deployment/cross-chain replay a code-level risk hypothesis. (source: AqueductEscrowDistributor.sol, lines 11-14, 31-37)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 4. Remainder dust loss in `splitCredit`
OBSERVATION: `splitCredit` deducts `totalAmount` from `msg.sender`, computes `share = totalAmount / n`, and credits `share` to each recipient without handling `totalAmount % n`. (source: AqueductEscrowDistributor.sol, lines 44-55)
INFERENCE: When division truncates, the remainder is removed from the sender's credit but not assigned to any recipient, causing silent dust loss. (source: AqueductEscrowDistributor.sol, lines 49-55)
UNKNOWN: Whether the intended business logic requires exact conservation of remainder dust is not established. (source: supplied brief source only; no specification)

### 5. `ecrecover` malformed-signature edge in `claimWithVoucher`
OBSERVATION: `claimWithVoucher` recovers `signer` with `ecrecover` and requires `signer == steward && signer != address(0)`. (source: AqueductEscrowDistributor.sol, lines 33-35)
OBSERVATION: The constructor sets `steward = msg.sender` and does not provide a function to change or clear `steward`. (source: AqueductEscrowDistributor.sol, lines 11-14)
INFERENCE: The explicit zero-address check prevents accepting a malformed signature when `steward` is non-zero; given this constructor, a zero-steward comparison path is not visible in the supplied source. (source: AqueductEscrowDistributor.sol, lines 11-14, 33-35)
UNKNOWN: Whether any deployment/migration context outside this source can result in `steward == address(0)` is not established. (source: supplied source only; no deployment/proxy context)

## What could not be checked
OBSERVATION: No reviewed runtime proof record matching this source was provided in the brief. (source: supplied brief evidence policy and absence of proof records)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Compilation, gas behavior, access-control expectations, voucher issuance process, and mainnet/testnet deployment behavior were not checked. (source: supplied brief source only; no compiler, tests, deployment, or operational data)
