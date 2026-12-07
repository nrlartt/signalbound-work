# Function reference

## setRoot(bytes32 root)

### Inputs

root: bytes32, the new Merkle root.

### Outputs

None.

### Reverts

NotAdmin when the caller is not the admin.

### Behaviour

The deployer is admin. setRoot may replace the root at any time and emits RootSet(root).

## claim(uint32 index, bytes32[] calldata proof)

### Inputs

index: uint32, the badge index to claim.
proof: bytes32[], the Merkle proof for the caller's leaf.

### Outputs

None directly; the caller receives badge number claimedCount.

### Reverts

NoRoot while the root is zero.
BadProof on a failed proof check.
AlreadyClaimed(uint32 index) when the index is already claimed.

### Behaviour

Verifies the caller's leaf against the root. A leaf is keccak256(bytes.concat(keccak256(abi.encode(account, index)))) for an address account and uint32 index, and proofs use sorted-pair hashing. Claims are tracked in a bitmap of uint256 words. On success it emits Claimed(address indexed account, uint32 indexed index, uint256 badge).

## isClaimed(uint32 index)

### Inputs

index: uint32, the badge index to check.

### Outputs

boolean: true if the index is claimed, otherwise false.

### Reverts

None.

## badgeOf(address)

### Inputs

account: address, the visitor address to look up.

### Outputs

uint256: the badge number, or 0 for none.

### Reverts

None.

## claimedCount()

### Inputs

None.

### Outputs

uint256: the number of badges claimed, counted from 1.

### Reverts

None.