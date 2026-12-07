# Events

## RootSet(bytes32 root)

Emitted when the admin calls setRoot and replaces the root at any time.

## Claimed(address indexed account, uint32 indexed index, uint256 badge)

Emitted when a visitor successfully claims a badge. The caller receives badge number claimedCount.

## Listening with ethers v6

These code samples use ethers v6.

```js
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);

contract.on("Claimed", (account, index, badge, event) => {
  console.log(account, index.toString(), badge.toString(), event.blockNumber);
});
```

### Filtering Claimed by account

```js
const filter = contract.filters.Claimed(account);
contract.on(filter, (account, index, badge, event) => {
  console.log(account, index.toString(), badge.toString());
});
```

No mainnet endpoints are used; supply your own RPC URL through process.env.RPC_URL.