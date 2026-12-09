# PropLoans events

This page shows how a client subscribes, including filtering Borrowed by borrower. Code samples use ethers v6.

## Events

- PropAdded(uint256 indexed id, bytes32 name)
- Borrowed(uint256 indexed id, address indexed borrower, uint40 dueAt)
- Returned(uint256 indexed id, address indexed borrower, bool late)
- StrikesCleared(address indexed who)

## Provider and contract setup

```js
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);
```

No mainnet endpoints are used.

## Subscribing to all events

```js
contract.on("Borrowed", (id, borrower, dueAt, event) => {
  console.log(id, borrower, dueAt);
});
```

## Filtering Borrowed by borrower

```js
const filter = contract.filters.Borrowed(null, borrower);
contract.on(filter, (id, borrower, dueAt, event) => {
  console.log(id, borrower, dueAt);
});
```

## Listening for returns

```js
contract.on("Returned", (id, borrower, late, event) => {
  console.log(id, borrower, late);
});
```

## Listening for strikes cleared

```js
contract.on("StrikesCleared", (who, event) => {
  console.log(who);
});
```

## Listening for props added

```js
contract.on("PropAdded", (id, name, event) => {
  console.log(id, name);
});
```

## Removing listeners

```js
contract.removeAllListeners("Borrowed");
```

## Open questions

- The licence is not specified.
- Compiler settings are not specified.
- Contract addresses are not specified.