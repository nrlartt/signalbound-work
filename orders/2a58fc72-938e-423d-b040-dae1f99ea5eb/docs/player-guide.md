# RideDraw player guide

This guide is for a rider entering the draw for a free summit ride.

## Making and keeping the seed and salt safe

Choose a uint256 seed and a bytes32 salt. Build the commitment with ethers v6:

```js
const abi = ethers.AbiCoder.defaultAbiCoder();
const hash = ethers.keccak256(abi.encode(["address", "uint256", "bytes32"], [sender, seed, salt]));
```

Keep the seed and salt private. Do not share them before revealing, because the commitment hides them but reveal publishes them.

## The two phases

Commit phase: call commit with the hash before commitEnd. Once per address per round.

Reveal phase: call reveal with the seed and salt from commitEnd until just before revealEnd.

## What happens if you forget to reveal

If you committed but did not reveal, your commitment is not counted and you cannot win. If nobody revealed, finish reverts with NoReveals.

## Bias caveat

The last revealer can bias the result by not revealing.

## Code sample notes

Code samples use ethers v6. No mainnet endpoints are used.