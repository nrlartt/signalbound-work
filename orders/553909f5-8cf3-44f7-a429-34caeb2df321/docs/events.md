# StuffChest events

This page describes how a front-end would subscribe to StuffChest events using ethers v6.

## Deposited(uint256 indexed n, bytes32 indexed lotHash, address depositor)

Emitted by `deposit` when a new lot is stored.

## Cited(uint256 indexed n, address citer)

Emitted by `cite` when a deposit receives a citation.

## Subscribing with ethers v6

```ts
import { ethers } from "ethers";

const provider = new ethers.JsonRpcProvider("not specified");
const contract = new ethers.Contract(address, abi, provider);

contract.on("Deposited", (n, lotHash, depositor, event) => {
  console.log("Deposit", n.toString(), lotHash, depositor);
});

contract.on("Cited", (n, citer, event) => {
  console.log("Citation", n.toString(), citer);
});
```

## Open questions

- The contract address is not specified.
- The ABI source is not specified.
- The RPC provider URL is not specified.
- Whether to use `on`, `once` or query filters is not specified.
- How to handle reconnection or lost events is not specified.
- Whether indexed topics should be filtered client-side is not specified.