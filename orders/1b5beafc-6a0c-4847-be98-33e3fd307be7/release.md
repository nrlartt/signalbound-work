# SunshineRecordLedger release

1. Deploy contract `SunshineRecordLedger` to Ethereum Sepolia (chain ID 11155111).
2. Use constructor arguments: none.
3. The deployment transaction must be sent by the verified order payer, `0x9628BF1D2995D2BEffC856412d671042Ea48704e`, because the constructor sets `networkCoordinator` to `msg.sender`.
4. After deployment, verify the contract address, bytecode, and ABI match the compiled artifact.
5. Verify `networkCoordinator()` returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
6. Add approved observer addresses with `addObserver`.
7. Observers submit daily readings with `submitReading`.
8. The coordinator flags unreliable readings with `flagReading`.
9. Bind the static reader page to the deployed address and test Sepolia JSON-RPC reads.
