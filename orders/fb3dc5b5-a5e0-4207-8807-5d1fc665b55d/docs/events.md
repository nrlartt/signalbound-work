# Events

PealRegister emits three indexed events. This page explains how to subscribe and filter them.

## `Submitted`
- **Signature**: `event Submitted(uint256 indexed id, address indexed submitter, uint8 bells);`
- **Parameters**:
  - `id`: The peal ID assigned at submission (starts at 1).
  - `submitter`: The address that called `submit`.
  - `bells`: The number of bells declared in the submission.
- **Subscribing (ethers v6)**:
  ```javascript
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const contract = new ethers.Contract(PEAL_REGISTER_ADDRESS, abi, provider);
  contract.filters.Submitted(null, null);
  ```
  The above creates a filter that fires for every `Submitted` event. Omitting the arguments keeps the filter open.

## `Verified`
- **Signature**: `event Verified(uint256 indexed id, address indexed captain);`
- **Parameters**:
  - `id`: The peal ID that was verified.
  - `captain`: The address of the captain who called `verify`.
- **Filtering by captain (ethers v6)**:
  ```javascript
  contract.filters.Verified(null, captainAddress);
  ```
  This filter fires only when the specified `captainAddress` verifies a peal.
- **Full query example**:
  ```javascript
  const filter = contract.filters.Verified(null, captainAddress);
  const logs = await provider.getLogs(filter);
  ```

## `Rejected`
- **Signature**: `event Rejected(uint256 indexed id, address indexed captain);`
- **Parameters**:
  - `id`: The peal ID that was rejected.
  - `captain`: The address of the captain who called `reject`.
- **Subscribing**: Same pattern as `Verified`; use `contract.filters.Rejected(null, captainAddress)` to filter by captain.

## Listening with `queryFilter`
- After a block mined, retrieve events:
  ```javascript
  const txReceipt = await provider.getTransactionReceipt(txHash);
  const logs = await contract.queryFilter(contract.filters.Submitted);
  ```
  This returns an array of event objects matching the filter criteria.