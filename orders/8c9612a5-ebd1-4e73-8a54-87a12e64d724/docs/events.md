# Events

EscapementBank emits two events. Clients can subscribe to these events using standard Ethereum event filtering.

## Deposited

- **Signature**: `Deposited(uint256 indexed n, bytes32 indexed typeHash, address depositor)`
- **Parameters**:
  - `n` – the deposit ID assigned to the new entry.
  - `typeHash` – the `bytes32` type identifier passed to `deposit`.
  - `depositor` – the address that called `deposit`.
- **Behaviour**: Emitted after a successful `deposit` call. All three parameters are indexed, allowing efficient filtering by any one of them.

## Cited

- **Signature**: `Cited(uint256 indexed n, address citer)`
- **Parameters**:
  - `n` – the deposit ID whose citation count was incremented.
  - `citer` – the address that called `cite`.
- **Behaviour**: Emitted after a successful `cite` call. The `n` parameter is indexed for filtering by deposit ID.

## Subscribing to Events

Clients can subscribe using any web3 library or RPC endpoint. Example using ethers v6:

```javascript
import { ethers } from "ethers";
const provider = new ethers.JsonRpcProvider("https://rpc.example.com");
const abi = [
  "event Deposited(uint256 indexed n, bytes32 indexed typeHash, address depositor)",
  "event Cited(uint256 indexed n, address citer)"
];
const contract = new ethers.Contract("0xYourContractAddress", abi, provider);

// Filter by deposit ID
const depFilter = contract.filters.Deposited(null, null, null);
depFilter.args.n.forEach(id => console.log("Deposited ID:", id));

// Filter by citer
const citFilter = contract.filters.Cited(null, ethers.AddressZero);
citFilter.watch((event) => console.log("Cited event:", event));
```

## Open Questions

- The brief does not specify whether events should be emitted in any particular order relative to the return value; the natural reading is that events fire after the state change is committed.
- No guidance is given on whether the contract should emit additional events (e.g., on `UnknownDeposit`); the brief only defines `Deposited` and `Cited`.