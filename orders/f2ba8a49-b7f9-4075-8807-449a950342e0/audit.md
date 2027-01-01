# Security Audit — CollateralBridgeVault.sol

## Findings (worst first)

### 1. Unprotected relayer update (Critical)
OBSERVATION: `updateRelayer` assigns `relayer = nextRelayer` with no caller check, role check, or ownership check. (source: CollateralBridgeVault.sol lines 39-41)
INFERENCE: Any caller can become the relayer and then use relayer-gated release or emergency withdrawal paths. (source: CollateralBridgeVault.sol lines 39-41, 22-37, 43-47)
UNKNOWN: Whether off-chain, deployment, or governance controls prevent this cannot be established from the supplied source. (source: CollateralBridgeVault.sol lines 39-41; no deployment or governance material supplied)

### 2. Release performs external call before replay-state update (High)
OBSERVATION: `releaseFromBridge` checks `!processed[digest]` at line 24, performs `recipient.call{value: amount}("")` at line 34, then sets `processed[digest] = true` at line 36. (source: CollateralBridgeVault.sol lines 24, 34, 36)
INFERENCE: A recipient contract could reenter `releaseFromBridge` with the same arguments before the replay flag is written. (source: CollateralBridgeVault.sol lines 23-24, 34, 36)
UNKNOWN: Whether this path is actually exploitable cannot be established from source alone because it depends on balance, recipient behavior, signature validity, and runtime outcomes. (source: CollateralBridgeVault.sol lines 22-37; no executable trace or runtime proof)

### 3. Emergency withdrawal can remove the full contract balance (High)
OBSERVATION: `emergencyWithdraw` requires `msg.sender == relayer`, then sends `address(this).balance` to caller-supplied `to`. (source: CollateralBridgeVault.sol lines 43-47)
INFERENCE: The relayer can remove all ETH, including user-locked principal and retained fees. (source: CollateralBridgeVault.sol lines 15-20, 43-47)
UNKNOWN: Whether operational controls restrict relayer key use or withdrawal timing cannot be established. (source: CollateralBridgeVault.sol lines 43-47; no operations material supplied)

### 4. Release amount is not tied to locked accounting (High)
OBSERVATION: `releaseFromBridge` transfers an arbitrary `amount` and marks `processed[digest] = true`, without reading or decrementing `locked`. (source: CollateralBridgeVault.sol lines 22, 34-36)
INFERENCE: A validly signed release can pay an amount not backed by the on-chain locked ledger. (source: CollateralBridgeVault.sol lines 15-19, 22, 34-36)
UNKNOWN: Whether off-chain relayer policy constrains `amount` to match locked accounting cannot be established. (source: CollateralBridgeVault.sol lines 22-36; no off-chain relayer logic supplied)

### 5. Fee rounds to zero for small deposits (Medium)
OBSERVATION: `feeBps` is 20 and fee is computed as `(msg.value * feeBps) / 10000`, with `locked[msg.sender] += (msg.value - fee)`. (source: CollateralBridgeVault.sol lines 7, 17-18)
INFERENCE: For deposits of 1 to 499 wei, integer division yields `fee == 0`, so the full deposit is credited. (source: CollateralBridgeVault.sol lines 7, 17-18)
UNKNOWN: Whether such small deposits are realistic or permitted in deployment cannot be established. (source: CollateralBridgeVault.sol lines 15-20; no deployment constraints supplied)

### 6. Bridge intent is not recorded and no redemption path exists (Medium)
OBSERVATION: `lockForBridge` accepts `destChainId` and `recipient` but stores only `locked[msg.sender]` and increments `nonce`. (source: CollateralBridgeVault.sol lines 15-20)
OBSERVATION: No function consumes `locked` for user redemption or withdrawal. (source: CollateralBridgeVault.sol lines 15-48)
INFERENCE: Deposits may be unrecoverable or unmatchable using only on-chain state. (source: CollateralBridgeVault.sol lines 15-20, 48)
UNKNOWN: Whether off-chain systems reconstruct bridge intent or provide reimbursement cannot be established. (source: CollateralBridgeVault.sol lines 15-20; no off-chain bridge specification supplied)

## Could not check
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploitability or safety claim is established by execution evidence. (source: semantic evidence policy in brief; no matching reviewed proof record provided)
UNKNOWN: Off-chain relayer behavior, deployment configuration, governance, and operational controls were not supplied and could not be checked. (source: supplied brief and CollateralBridgeVault.sol lines 1-49)