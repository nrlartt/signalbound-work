# RideDraw events

Events: RoundOpened, Committed, Revealed and Finished.

## RoundOpened

Fields: indexed id as uint256, commitEnd as uint40, revealEnd as uint40.

## Committed

Fields: indexed id as uint256, indexed who as address.

## Revealed

Fields: indexed id as uint256, indexed who as address.

## Finished

Fields: indexed id as uint256, winner as address.

## How a client listens

Use ethers v6. Create a provider and contract:

```js
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);
```

Listen to all Committed events:

```js
contract.on(contract.filters.Committed(), (log) => {
  console.log(log.args.id, log.args.who);
});
```

Filter Committed by round id:

```js
contract.on(contract.filters.Committed(roundId), (log) => {
  console.log(log.args.who);
});
```

No mainnet endpoints are used.