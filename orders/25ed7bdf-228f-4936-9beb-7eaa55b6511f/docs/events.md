# ThreadLot events

## LotRegistered(uint256 indexed lot, address indexed registrant, bytes6 colourHex)

Emitted when a lot is registered. Both lot and registrant are indexed, so they can be used as filter topics.

## LotRetired(uint256 indexed lot)

Emitted when a lot is retired. The lot is indexed, so it can be used as a filter topic.

## How an app would listen

An application can listen for these events using a provider such as ethers v6. Because lot and registrant are indexed in LotRegistered, an app can filter by a specific lot number or registrant address. Because lot is indexed in LotRetired, an app can filter by lot number.

### Example: listening for LotRegistered with ethers v6

This example uses ethers v6.

```javascript
import { ethers } from 'ethers';

const contract = new ethers.Contract(address, abi, provider);

contract.on('LotRegistered', (lot, registrant, colourHex, event) => {
  console.log('Lot registered:', lot.toString(), registrant, colourHex);
});
```

### Example: listening for LotRetired with ethers v6

This example uses ethers v6.

```javascript
import { ethers } from 'ethers';

const contract = new ethers.Contract(address, abi, provider);

contract.on('LotRetired', (lot, event) => {
  console.log('Lot retired:', lot.toString());
});
```

## Open questions

- The brief does not state the contract address or ABI, so the examples use placeholder variables that must be replaced.
- The brief does not state whether events are emitted for lots that fail validation and revert.