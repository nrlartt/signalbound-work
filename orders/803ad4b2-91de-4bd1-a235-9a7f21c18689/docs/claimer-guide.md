# Claimer guide

## Get your index and proof

Ask the allow-list administrator for your visitor index and the Merkle proof for your leaf. A leaf is keccak256(bytes.concat(keccak256(abi.encode(account, index)))) for your address and uint32 index, and proofs use sorted-pair hashing.

## Check isClaimed first

Before claiming, call isClaimed(uint32 index) with your index. If it returns true, the index is already claimed and you should not submit a claim.

## Claim your badge

Call claim(uint32 index, bytes32[] calldata proof) with your index and proof. The caller receives badge number claimedCount, counted from 1. On success the contract emits Claimed(address indexed account, uint32 indexed index, uint256 badge).

## After a new root

The admin may replace the root at any time with setRoot(bytes32 root), which emits RootSet(bytes32 root). If a new root makes an old proof fail, claim reverts BadProof. Obtain a fresh proof against the current root and retry.

## Check your badge

Call badgeOf(address) with your address. It returns your badge number, or 0 for none.

## Code sample

This code sample uses ethers v6.

```js
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);

const already = await contract.isClaimed(index);
if (!already) {
  await contract.claim(index, proof);
}
const badge = await contract.badgeOf(account);
```

No mainnet endpoints are used; supply your own RPC URL through process.env.RPC_URL.