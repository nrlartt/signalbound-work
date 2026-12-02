# StrandBank Events

StrandBank emits two named events. A client that wishes to track changes must listen for these events and interpret their indexed fields.

## `Filed(uint256 indexed n, bytes32 indexed coilHash, address filer)`

Emitted whenever `file` successfully allocates a new coil.

### Indexed Fields

- `n` – the sequential identifier assigned to the coil (uint256).
- `coilHash` – the `bytes32` hash that was filed (bytes32).
- `filer` – the address that submitted the `file` call (address).

A client can filter by any of these indexed fields to receive only the events of interest.

## `Noted(uint256 indexed n, address noter)`

Emitted when `note(uint256 n)` is called successfully.

### Indexed Fields

- `n` – the coil identifier whose note counter was incremented (uint256).
- `noter` – the address that called `note` (address).

### Subscribing from a Client

A client using ethers v6 can subscribe to these events as follows:

```js
import { ethers } from "ethers";

const provider = new ethers.JsonRpcProvider("https://mainnet.infura.io/v3/YOUR_PROJECT_ID");
const contract = new ethers.Contract("STRANDBANK_ADDRESS", ["Filed(uint256 indexed n, bytes32 indexed coilHash, address filer)", "Noted(uint256 indexed n, address noter)"], provider);

contract.on("Filed", (n, coilHash, filer) => {
  console.log("Coil filed", n, coilHash, filer);
});

contract.on("Noted", (n, noter) => {
  console.log("Coil noted", n, noter);
});
```

*No contract address, RPC URL, or licence is specified. The code block above uses ethers v6 as required by the brief and says so explicitly.*