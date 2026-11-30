# HymnIndex Events

## TuneAdded

Emitted when a tune is successfully registered.

### Parameters

- n: uint256, indexed — the tune number
- nameHash: bytes32, indexed — the hash of the tune name
- adder: address — the address that added the tune

### Example with viem

```ts
const logs = await client.getContractEvents({
  address: '0x...',
  abi: hymnIndexAbi,
  eventName: 'TuneAdded'
})
```

## Open questions

- Is TuneAdded the only event the contract emits? The brief lists only this one.
- The deployed contract address for listening to events is not specified.