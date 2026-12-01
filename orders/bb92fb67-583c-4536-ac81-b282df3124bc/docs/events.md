# Events

PassageBook emits two events. This page explains each one and how a client subscribes using ethers v6.

## Booked(uint256 indexed n, bytes32 indexed boat, address booker)

Emitted when a booking is created. Both `n` and `boat` are indexed topics, so a client can filter by booking id or boat.

## Cancelled(uint256 indexed n, address booker)

Emitted when a booking is cancelled. `n` is an indexed topic.

## How a client subscribes

With ethers v6, attach a listener to the contract object:

```js
passageBook.on("Booked", (n, boat, booker, event) => {
  console.log("Booked", n.toString(), boat, booker);
});

passageBook.on("Cancelled", (n, booker, event) => {
  console.log("Cancelled", n.toString(), booker);
});
```

To listen for past events, use `queryFilter`:

```js
const logs = await passageBook.queryFilter(
  passageBook.filters.Booked(null, boatId, null),
  fromBlock,
  toBlock
);
```

## Open questions

- The brief does not state the contract address to connect to.
- The brief does not state which network or provider URL to use.