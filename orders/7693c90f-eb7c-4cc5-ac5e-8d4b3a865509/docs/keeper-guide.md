# FeedRota keeper guide

This guide is for keepers on shift. It covers a worked feeding round, picking an interval, reading the overdue list and encoding tank names as bytes16.

## Prerequisites

You need the contract address, the ABI and an RPC URL. The deployer is headKeeper and is the only address that can add tanks, set intervals and manage feeders.

```javascript
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);
```

## Encoding tank names as bytes16

addTank takes name as bytes16. ethers.encodeBytes32String is not suitable for bytes16. Use zero-padded UTF-8 bytes instead.

```javascript
const name = ethers.zeroPadBytes(ethers.toUtf8Bytes('North Tank'), 16);
```

This produces a 16-byte value suitable for the bytes16 parameter.

## Adding a tank

headKeeper calls addTank with the encoded name and an interval in minutes. Intervals must be between 30 and 2880 minutes. The tank receives the next available id starting from 1.

## Picking an interval

Choose an interval based on the species and tank size, within the allowed 30 to 2880 minutes. Shorter intervals suit fast-metabolism species; longer intervals suit slower-feeding stock. Once set, use setInterval to change it, also headKeeper-only and subject to the same 30 to 2880 minute limit.

## Managing feeders

headKeeper adds a feeder with addFeeder and removes one with removeFeeder. Only registered feeders may call feed.

## Worked feeding round

A feeder checks which tanks are due, then feeds each one in turn.

1. Call overdue to get tank ids past due in ascending order.
2. For each tank, call tankOf to read name, intervalMinutes, lastFed, lastFeeder and feedCount.
3. Call feed(tank) for each tank that needs feeding.
4. If feed reverts TooSoon with nextAt, wait until nextAt or later, then retry that tank.

Example round:

```javascript
const due = await contract.overdue();
for (const tank of due) {
  const [name, intervalMinutes, lastFed, lastFeeder, feedCount] = await contract.tankOf(tank);
  try {
    await contract.feed(tank);
    console.log('Fed', name, 'as feed number', feedCount + 1);
  } catch (error) {
    if (error.name === 'TooSoon') {
      console.log('Too soon for', name, 'next at', error.nextAt);
    }
  }
}
```

## Reading the overdue list

overdue returns ids past due in ascending order. A tank is past due when the current time is at or past nextDue, where nextDue is last feeding plus interval, or the time the tank was added if never fed.

```javascript
const overdueIds = await contract.overdue();
console.log('Tanks needing attention:', overdueIds.length);
```

## Reading tank state

tankOf returns name, intervalMinutes, lastFed, lastFeeder and feedCount. nextDue returns the next due timestamp.

## Open questions

None. The paid brief states all facts used in this guide.