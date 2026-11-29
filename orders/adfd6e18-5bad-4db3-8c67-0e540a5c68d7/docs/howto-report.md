# How to report a sighting

## Before you start

You need an Ethereum-compatible provider and the viem library. Every example in this guide uses viem.

## Step 1: Convert coordinates to micro-degrees

SwarmSighting stores latitude and longitude as `int32` micro-degrees. To convert decimal degrees, multiply by 1,000,000 and round to the nearest integer.

For example, London is at 51.5074° latitude:

51.5074 × 1,000,000 = 51,507,400

So `latE6` is 51,507,400. This is within the valid range of ±90,000,000.

Longitude works the same way, with a valid range of ±180,000,000.

## Step 2: Choose a size class

`sizeClass` must be 1, 2, or 3. Any other value causes `report` to revert with `BadSize`.

## Step 3: Call report with viem

```ts
import { createPublicClient, createWalletClient, http, parseAbi } from 'viem'

const abi = parseAbi([
  'function report(int32 latE6, int32 lonE6, uint8 sizeClass)',
  'event SwarmReported(uint256 indexed n, address indexed reporter, uint8 sizeClass)'
])

const client = createWalletClient({
  chain: /* your chain */,
  transport: http()
})

const hash = await client.writeContract({
  address: '0x...', // deployed address not specified in the brief
  abi,
  functionName: 'report',
  args: [51507400, -122419400, 2]
})
```

Replace `0x...` with the deployed contract address. The brief does not specify a deployed address.

## Step 4: Check the rate limit

The same address cannot report again less than 600 seconds after its last report. If you try, `report` reverts with `TooSoon(uint256 nextAllowed)`, where `nextAllowed` is the earliest timestamp at which the address may report again.

## Step 5: Confirm the event

After a successful transaction, look for the `SwarmReported` event with the report index, your address, and the size class you submitted.

## What this step did not do

The brief did not specify a licence, compiler settings, or a deployed address. These are open questions and are not answered here.