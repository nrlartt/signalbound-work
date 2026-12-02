# Subscribing to Events

LatchBox emits two named events that clients can listen to. This page explains how to subscribe using ethers v6.

## `Sealed`

- **Signature**: `Sealed(uint256 indexed id, address indexed sealer, bytes32 digest, uint40 openAt)`
- **Parameters**:
  - `id`: The note ID assigned at seal time.
  - `sealer`: The address that called `seal`.
  - `digest`: The content hash stored in the note.
  - `openAt`: The timestamp after which the note may be opened.
- **Subscribing (ethers v6)**:
  ```js
  const { EventProvider } = require('ethers');
  const provider = new EventProvider('https://mainnet.infura.io/v3/YOUR_KEY');
  const contract = new Contract(ADDRESS, ABI, provider);
  contract.on('Sealed', (id, sealer, digest, openAt) => {
    console.log('Note', id, 'sealed by', sealer);
  });
  ```
- **Note**: `id` and `sealer` are indexed; `digest` and `openAt` are not indexed.

## `Opened`

- **Signature**: `Opened(uint256 indexed id, address indexed opener, uint256 size)`
- **Parameters**:
  - `id`: The note ID that was opened.
  - `opener`: The address that called `open`.
  - `size`: The size of the preimage in bytes that successfully opened the note.
- **Subscribing (ethers v6)**:
  ```js
  contract.on('Opened', (id, opener, size) => {
    console.log('Note', id, 'opened by', opener, 'with preimage size', size, 'bytes');
  });
  ```
- **Usage tip**: Filter by `id` or `opener` in the UI if you only want a subset of events.

*All examples on this page use ethers v6.*