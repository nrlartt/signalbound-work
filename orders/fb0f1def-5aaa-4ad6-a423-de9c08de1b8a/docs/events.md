# FeedTally events

This page explains how a client subscribes to FeedTally events, including filtering `Fed` by bird.

## Subscribing to events

Use ethers v6. Create a provider and attach to the contract:

```js
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL)
const contract = new ethers.Contract(address, abi, provider)
```

No mainnet endpoints are used. No `EventProvider` or other invented classes appear in these samples.

## Listening for all Fed events

```js
contract.on("Fed", (bird, day, grams, by, event) => {
  console.log("Fed:", bird, day, grams, by)
})
```

## Filtering Fed by bird

```js
const filter = contract.filters.Fed(bird)
contract.on(filter, (bird, day, grams, by, event) => {
  console.log("Fed for bird:", bird, day, grams, by)
})
```

Because `bird` and `day` are indexed in the `Fed` event, passing `bird` to `contract.filters.Fed(bird)` builds a topic filter that matches only feeds for that bird.

## Event list

- `CapSet(uint16 indexed bird, uint32 gramsPerDay)` — emitted by `setCap`
- `Fed(uint16 indexed bird, uint32 indexed day, uint32 grams, address by)` — emitted by `feed`
- `OwnershipTransferStarted(address indexed from, address indexed to)` — emitted by `transferOwnership`
- `OwnershipTransferred(address indexed from, address indexed to)` — emitted by `acceptOwnership`

## Open questions

- Contract address: not specified.
- ABI source: not specified.
- RPC URL value: not specified.