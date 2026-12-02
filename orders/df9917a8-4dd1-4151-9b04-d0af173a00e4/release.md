# Release

## Broadcast EscapementBank — Step 3 of 3: Deploy

### Deployment
- **Network**: Ethereum Sepolia (chain ID 11155111)
- **Contract**: EscapementBank
- **Constructor arguments**: [] (empty array, no inputs)
- **Deployer**: 0x9628BF1D2995D2BEffC856412d671042Ea48704e (the payer)
- **Command**: `forge create --rpc-url https://rpc.sepolia.eth.ls.dev EscapementBank --sender 0x9628BF1D2995D2BEffC856412d671042Ea48704e`

### Post-deployment checks
- Verify the contract is deployed at the expected Sepolia address.
- Confirm the creation transaction hash is recorded on Sepolia explorer.
- Call `bank.count()` and assert it returns `0`.
- Call `bank.deposit(TYPE_ANCHOR, 1, 10)` and assert the returned id is `1`.
- Call `bank.cite(1)` and verify the citation counter increments.
- Verify the `Deposited` and `Cited` events emit correctly.

### Contract purpose
EscapementBank is a broadcast escrow registry where makers register escapements so a later movement can cite the type it uses. The contract has no owner, no payable functions, and no constructor arguments.