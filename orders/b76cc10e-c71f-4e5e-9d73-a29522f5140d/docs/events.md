# Events

## Issued(address indexed skater, uint16 amount, uint40 expiresAt)

Emitted when issue adds a batch. The skater is indexed, so a client can filter by skater.

## Spent(address indexed skater, uint16 amount)

Emitted when spend uses credits. The skater is indexed.

## Listening with ethers v6

Use `new ethers.JsonRpcProvider(process.env.RPC_URL)` and `new ethers.Contract(address, abi, provider)`. Listen with `contract.on("Spent", ...)`. Filter Issued by skater with `contract.filters.Issued(skater)`. No mainnet endpoints are used.

### Example: filter Issued by skater

```js
const filter = contract.filters.Issued(skaterAddress)
const logs = await provider.getLogs(filter)
```

### Example: listen for Spent

```js
contract.on("Spent", (skater, amount, event) => {
  console.log(skater, amount.toString(), event.blockNumber)
})
```