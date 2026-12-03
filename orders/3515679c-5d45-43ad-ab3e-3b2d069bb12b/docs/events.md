# Events

BedVote emits two indexed events. Clients can subscribe to them using ethers v6.

## Opened
- **Signature** – `Opened(uint256 indexed id, address indexed opener, uint8 options, uint40 endsAt)`
- **What it signals** – a new ballot has been created. The `id` can be used in subsequent `vote`, `tally`, and `winner` calls.
- **Subscribing (ethers v6)**
```js
import { ethers } from "ethers";
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const address = "0xYourContractAddress";
const abi = ["event Opened(uint256 indexed id, address indexed opener, uint8 options, uint40 endsAt)"];
const contract = new ethers.Contract(address, abi, provider);
contract.on("Opened", (id, opener, options, endsAt) => {
  console.log("Ballot opened", id, options, endsAt);
});
```

## Voted
- **Signature** – `Voted(uint256 indexed id, address indexed voter, uint8 option)`
- **What it signals** – a voter has cast a ballot. The `id` identifies the ballot, `voter` is the caller, and `option` is the chosen choice.
- **Subscribing (ethers v6)**
```js
contract.on("Voted", (id, voter, option) => {
  console.log("New vote", voter, "option", option, "in ballot", id);
});
```

## Subscription notes
- Do not use mainnet RPC URLs for testing; use a local or testnet endpoint.
- The `EventProvider` class does not exist in ethers v6; use `contract.on` as shown above.
- Each event subscription is per‑contract; create a new `Contract` instance if you need to monitor multiple addresses.