# VisitorBadge

## Overview

VisitorBadge lets addresses on an allow-list claim a numbered visitor badge with a Merkle proof. It is not an NFT, holds no ETH and nothing is payable.

## Roles

The deployer is admin.

## Functions

- setRoot(bytes32 root): admin-only, may replace the root at any time, reverts NotAdmin for non-admin callers.
- claim(uint32 index, bytes32[] calldata proof): verifies the caller's leaf against the root and mints badge number claimedCount.
- isClaimed(uint32 index): view, returns whether an index is claimed.
- badgeOf(address): view, returns the badge number for an address or 0 for none.
- claimedCount(): view, returns the number of badges claimed, counted from 1.

## Errors

- NotAdmin: setRoot called by a non-admin.
- NoRoot: claim called while the root is zero.
- BadProof: claim proof fails verification.
- AlreadyClaimed(uint32 index): index already used.

## Events

- RootSet(bytes32 root): emitted when the admin sets a new root.
- Claimed(address indexed account, uint32 indexed index, uint256 badge): emitted when a badge is claimed.

## Claims

A leaf is keccak256(bytes.concat(keccak256(abi.encode(account, index)))) for an address account and uint32 index, and proofs use sorted-pair hashing. Claims are tracked in a bitmap of uint256 words. The caller receives badge number claimedCount.

## Licence

Not specified.

## Compiler settings

Not specified.

## Deployed addresses

Not specified.