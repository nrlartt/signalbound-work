# Custodial Control Audit

## Findings

1. Unrestricted custodian replacement.
OBSERVATION: `setCustodian(address next)` has no access-control check and assigns `peatWarden = next`. (source: supplied contract, `setCustodian`)
INFERENCE: Any caller can replace the custodian, so the intended warden-only controls on `payCrew` and `collectFees` can be bypassed by first calling `setCustodian`. (source: OBSERVATION above and `payCrew`/`collectFees` checks)

2. Fee changes rely on `tx.origin`.
OBSERVATION: `setProcessingBps(uint256 bps)` checks `require(tx.origin == peatWarden, "warden only")`. (source: supplied contract, `setProcessingBps`)
INFERENCE: Using `tx.origin` instead of `msg.sender` is a fragile authorization check and can misattribute authority in contract-mediated calls. (source: OBSERVATION above)

3. Processing fee is unbounded.
OBSERVATION: `setProcessingBps` accepts any `uint256 bps` and stores it in `processingBps`. (source: supplied contract, `setProcessingBps`)
INFERENCE: A custodian can set a fee above 10000 bps, making `amount - fee` underflow in Solidity 0.8 and revert `withdrawPledge`. (source: OBSERVATION above and `withdrawPledge` arithmetic)

4. Custodian replacement is not paired with fee reset or validation.
OBSERVATION: `setCustodian` performs only assignment and does not validate `next` or reset `processingBps`. (source: supplied contract, `setCustodian`)
INFERENCE: A zero or unintended address can become custodian, and an existing high fee can persist across custodian changes. (source: OBSERVATION above)

## What could not be checked
UNKNOWN: Whether any external governance, multisig, or off-chain process is intended to authorize custodian changes; the supplied source contains no such mechanism. (source: supplied contract only)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
