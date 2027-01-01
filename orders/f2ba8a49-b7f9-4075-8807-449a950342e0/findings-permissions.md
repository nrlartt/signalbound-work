# Permissions findings

## findings

OBSERVATION: `updateRelayer(address nextRelayer)` is declared `external` and assigns `relayer = nextRelayer` with no caller check, role check, or ownership check. (source: CollateralBridgeVault.sol, lines 39-41)
INFERENCE: Any externally owned account or contract can change the `relayer` state variable because no authorization condition guards the assignment. (source: CollateralBridgeVault.sol, lines 39-41)
OBSERVATION: `constructor(address _relayer)` sets `relayer = _relayer` without checking for a zero address. (source: CollateralBridgeVault.sol, lines 11-13)
INFERENCE: Deployment can initialize the trusted relayer role to `address(0)`, leaving the role value uninitialized to a valid signer/admin address until changed. (source: CollateralBridgeVault.sol, lines 11-13)
OBSERVATION: `updateRelayer` performs no zero-address validation and emits no event for the role change. (source: CollateralBridgeVault.sol, lines 39-41)
INFERENCE: The relayer role can be set to `address(0)` and role changes are not observable from contract-emitted events in this source. (source: CollateralBridgeVault.sol, lines 39-41)

OBSERVATION: `emergencyWithdraw(address payable to)` requires `msg.sender == relayer` and then sends `address(this).balance` to the caller-supplied `to` address. (source: CollateralBridgeVault.sol, lines 43-47)
OBSERVATION: The `emergencyWithdraw` function has no separate timelock, multisig, owner role, amount limit, or recipient restriction beyond the `relayer` equality check. (source: CollateralBridgeVault.sol, lines 43-47)
INFERENCE: The relayer role is the sole authorization gate for withdrawing the contract's full ETH balance to an arbitrary address. (source: CollateralBridgeVault.sol, lines 43-47)

OBSERVATION: `releaseFromBridge` is `external` with no `msg.sender` role check; it authorizes by recovering a signer with `ecrecover` and requiring `signer == relayer`. (source: CollateralBridgeVault.sol, lines 22-37)
OBSERVATION: The `releaseFromBridge` digest is computed as `keccak256(abi.encodePacked(recipient, amount, srcChainId, msgNonce))` and does not include `address(this)` or `block.chainid`. (source: CollateralBridgeVault.sol, lines 22-24)
INFERENCE: Release authorization depends on relayer signature validity for the computed digest, and the relayer address used for that check is the mutable `relayer` state variable. (source: CollateralBridgeVault.sol, lines 22-24, 32-33, 39-41)

OBSERVATION: `lockForBridge` is `external payable`, requires `msg.value > 0`, credits `locked[msg.sender]`, and increments `nonce` without any access-control restriction. (source: CollateralBridgeVault.sol, lines 15-20)
OBSERVATION: `receive()` is `external payable` with no access control or accounting logic. (source: CollateralBridgeVault.sol, line 49)
INFERENCE: `lockForBridge` and `receive` are permissionless entry points; this is consistent with deposit/receipt behavior and is not by itself a missing-authorization defect for a caller depositing its own funds. (source: CollateralBridgeVault.sol, lines 15-20, 49)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether the relayer key is operationally protected, rotated, or managed by a multisig is not established. (source: CollateralBridgeVault.sol, lines 5, 11-13, 39-41; no deployment or governance documentation supplied)
UNKNOWN: Whether off-chain relayer signature generation enforces domain separation or replay protections beyond the on-chain `processed` digest is not established. (source: CollateralBridgeVault.sol, lines 22-37; no off-chain relayer code supplied)
UNKNOWN: Whether the contract is intended to have an owner/admin distinct from the relayer role is not established. (source: CollateralBridgeVault.sol, full contract; no specification supplied)
