# FeedRota events

This page describes listening to FeedRota events and filtering them.

## Events

- TankAdded(uint256 indexed tank, bytes16 name, uint32 intervalMinutes)
- IntervalChanged(uint256 indexed tank, uint32 intervalMinutes)
- Fed(uint256 indexed tank, address indexed feeder, uint32 feedCount)

## Listening with ethers v6

Create a provider and contract instance, then attach listeners.

```javascript
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);

contract.on('TankAdded', (tank, name, intervalMinutes, event) => {
  console.log('Tank added', tank, name, intervalMinutes);
});

contract.on('IntervalChanged', (tank, intervalMinutes, event) => {
  console.log('Interval changed', tank, intervalMinutes);
});

contract.on('Fed', (tank, feeder, feedCount, event) => {
  console.log('Fed', tank, feeder, feedCount);
});
```

## Filtering Fed by tank and by feeder

Use contract.filters.Fed to build a topic filter, then query with contract.queryFilter.

Filter Fed by tank only:

```javascript
const filterByTank = contract.filters.Fed(tankId, null);
const logsByTank = await contract.queryFilter(filterByTank);
```

Filter Fed by feeder only:

```javascript
const filterByFeeder = contract.filters.Fed(null, feederAddress);
const logsByFeeder = await contract.queryFilter(filterByFeeder);
```

Filter Fed by both tank and feeder:

```javascript
const filterByBoth = contract.filters.Fed(tankId, feederAddress);
const logsByBoth = await contract.queryFilter(filterByBoth);
```

The indexed tank and feeder fields allow efficient log filtering by either or both parameters.