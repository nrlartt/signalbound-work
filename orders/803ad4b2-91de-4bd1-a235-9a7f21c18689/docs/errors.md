# Errors

## NotAdmin

### Cause

setRoot(bytes32 root) was called by an address that is not the admin. The deployer is admin.

### Client response

Do not retry with the same caller. Have the admin call setRoot, or confirm the caller's address before retrying.

## NoRoot

### Cause

claim(uint32 index, bytes32[] calldata proof) was called while the root is zero.

### Client response

Wait for the admin to call setRoot with a non-zero root, then retry the claim.

## BadProof

### Cause

The Merkle proof supplied to claim does not verify the caller's leaf against the current root. A leaf is keccak256(bytes.concat(keccak256(abi.encode(account, index)))) for an address account and uint32 index, and proofs use sorted-pair hashing.

### Client response

Obtain a fresh proof for the caller's address and index against the current root, then retry. Do not reuse a proof from a previous root.

## AlreadyClaimed(uint32 index)

### Cause

The index is already claimed. Claims are tracked in a bitmap of uint256 words.

### Client response

Use badgeOf(address) to find the badge already held, or choose a different unclaimed index. Do not attempt to claim the same index again.