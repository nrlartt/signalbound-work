# Economics / Money Findings

## Findings

### F1 - Unprotected relayer update gives any caller control over relayer-gated fund movements (Critical)
OBSERVATION: `updateRelayer` is `external` and assigns `relayer = nextRelayer` with no caller authorization check. (source: CollateralBridgeVault.sol:L38-L40)
OBSERVATION: `releaseFromBridge` requires `signer == relayer` before sending `amount` to `recipient` via `call`. (source: CollateralBridgeVault.sol:L22-L35)
OBSERVATION: `emergencyWithdraw` requires `msg.sender == relayer` and then sends the contract's entire ETH balance to `to`. (source: CollateralBridgeVault.sol:L42-L46)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### F2 - Relayer emergency withdrawal can remove all ETH, including user-locked principal and retained fees (High)
OBSERVATION: `lockForBridge` accepts ETH and credits `locked[msg.sender] += (msg.value - fee)` but does not reduce `locked` anywhere in the contract. (source: CollateralBridgeVault.sol:L15-L20)
OBSERVATION: `emergencyWithdraw` transfers `address(this).balance` to the relayer-chosen address and does not consult `locked` balances. (source: CollateralBridgeVault.sol:L42-L46)
OBSERVATION: The contract can also receive ETH through `receive()`. (source: CollateralBridgeVault.sol:L48)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether operational controls outside this contract restrict relayer key use or withdrawal timing could not be established. (source: supplied source only; no deployment, governance, or operations material)

### F3 - Bridge release pays caller-specified amounts based on signature validity, not locked-accounting debits (High)
OBSERVATION: `releaseFromBridge` computes a digest from `recipient, amount, srcChainId, msgNonce`, verifies a 65-byte signature against `relayer`, then sends `amount` to `recipient` and marks `processed[digest] = true`. (source: CollateralBridgeVault.sol:L22-L36)
OBSERVATION: `releaseFromBridge` does not read or decrement `locked`, does not compare `amount` to any depositor balance, and does not bind the digest to `address(this)` or `block.chainid`. (source: CollateralBridgeVault.sol:L22-L36)
OBSERVATION: The `locked` mapping is written only in `lockForBridge`. (source: CollateralBridgeVault.sol:L8, L19)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### F4 - Lock fee is deducted from user credit but retained in-contract with no dedicated fee accounting or recipient (Medium)
OBSERVATION: `lockForBridge` computes `fee = (msg.value * feeBps) / 10000` and credits only `msg.value - fee` to `locked[msg.sender]`. (source: CollateralBridgeVault.sol:L18-L19)
OBSERVATION: `feeBps` is set to `20` and there is no function that transfers fees, tracks accrued fees, or changes `feeBps`. (source: CollateralBridgeVault.sol:L7, L15-L48)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: The intended fee recipient and whether off-chain settlement expects this retained-fee behavior could not be established. (source: supplied source only; no specification or deployment brief)

### F5 - Lock records no bridge destination request data, creating economic loss risk from unrecoverable or unmatchable deposits (Medium)
OBSERVATION: `lockForBridge` accepts `destChainId` and `recipient` arguments but does not use them in storage, events, or the digest; it only updates `locked[msg.sender]` and increments `nonce`. (source: CollateralBridgeVault.sol:L15-L20)
OBSERVATION: The contract exposes no user withdrawal function and no function that consumes `locked` for redemption. (source: CollateralBridgeVault.sol:L15-L48)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether off-chain systems reconstruct bridge intent from transactions/calldata or provide separate reimbursement could not be established. (source: supplied source only; no off-chain bridge specification)

## Limits
OBSERVATION: This review covered only the supplied `CollateralBridgeVault.sol` source from the economics/money angle (who can take what, when, and user loss conditions). (source: supplied brief; CollateralBridgeVault.sol:L1-L49)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Math edge cases, full access-control taxonomy beyond money control, reentrancy/flow ordering risks, signature malleability details, compiler/runtime behavior, and deployment configuration were not assessed in depth. (source: supplied brief step scope; CollateralBridgeVault.sol:L1-L49)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitation or safety claim is proven. (source: supplied brief semantic evidence policy)
