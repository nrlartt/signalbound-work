# Control Flow Findings

## Findings

### 1. External call before replay-state update in releaseFromBridge (highest flow risk)
OBSERVATION: `releaseFromBridge` checks `!processed[digest]` at line 24, then performs an external value transfer with `recipient.call{value: amount}("")` at line 34, then sets `processed[digest] = true` at line 36. (source: CollateralBridgeVault.sol lines 24, 34, 36)
OBSERVATION: The replay guard key `digest` is derived from `recipient, amount, srcChainId, msgNonce` at line 23 and is only marked processed after the external call returns successfully. (source: CollateralBridgeVault.sol lines 23-24, 36)
INFERENCE: Because the external call occurs before the processed flag is written, a recipient contract could reenter `releaseFromBridge` during line 34 with the same arguments while line 24 still sees `processed[digest] == false`, allowing repeated release attempts for the same digest in one call stack. This matters because it is a control-flow ordering weakness (checks-effects-interactions not followed) that could lead to multiple transfers if other preconditions still hold. (source: OBSERVATION lines 24, 34, 36; CollateralBridgeVault.sol lines 23-24)
UNKNOWN: Whether this reentrancy path is actually exploitable to drain funds cannot be established from source alone because it depends on contract balance, recipient behavior, signature/relayer validity for the same call, and runtime execution outcomes. (source: CollateralBridgeVault.sol lines 22-37; no executable trace or runtime proof)

### 2. emergencyWithdraw performs external call with no post-call state update
OBSERVATION: `emergencyWithdraw` checks `msg.sender == relayer` at line 44, then performs `to.call{value: address(this).balance}("")` at line 45 and has no state update after the call. (source: CollateralBridgeVault.sol lines 44-47)
INFERENCE: There is no local state in `emergencyWithdraw` that can be desynchronized by reentry after line 45; from a control-flow perspective this is lower risk than the release path, though it still relies on an external call succeeding. (source: OBSERVATION lines 44-47; CollateralBridgeVault.sol lines 43-47)
UNKNOWN: Whether `to` is a trusted EOA or a contract with fallback logic is not established. (source: CollateralBridgeVault.sol lines 43-47; no deployment/caller context)

### 3. No loops or unbounded iteration observed
OBSERVATION: The supplied contract contains no `for`, `while`, or `do` loops; all functions execute straight-line logic. (source: CollateralBridgeVault.sol lines 1-50)
INFERENCE: No non-terminating loop or gas-exhaustion-from-iteration pattern is visible from control flow in the supplied source. (source: OBSERVATION lines 1-50)

### 4. Other external-call/order observations
OBSERVATION: `lockForBridge` accepts Ether, computes a fee, updates `locked[msg.sender]` and increments `nonce`, and makes no external calls. (source: CollateralBridgeVault.sol lines 15-20)
OBSERVATION: `updateRelayer` performs only a state assignment to `relayer` and makes no external calls. (source: CollateralBridgeVault.sol lines 39-41)
OBSERVATION: `receive()` is payable and contains no logic or external calls. (source: CollateralBridgeVault.sol line 49)
INFERENCE: From the control-flow/ordering angle, `lockForBridge`, `updateRelayer`, and `receive` do not show reentrancy or call-ordering hazards in the supplied source. (source: OBSERVATION lines 15-20, 39-41, 49)

## Limits
OBSERVATION: This review was limited to control-flow shape: reentrancy, loops/non-termination, external calls, and ordering of checks/effects/interactions in the supplied source. (source: task brief; CollateralBridgeVault.sol lines 1-50)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Math correctness, access-control authorization design, signature/domain-separation correctness, and economic attack viability were not assessed in this specialist note. (source: task brief angle limitation; CollateralBridgeVault.sol lines 1-50)
