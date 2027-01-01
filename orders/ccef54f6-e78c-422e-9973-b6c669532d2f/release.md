# Release

1. Deploy the compiled contract `BountyEscrow` to Ethereum Sepolia (chain ID 11155111).
2. The constructor takes no arguments, so send an empty constructor argument list.
3. The deployment transaction is sent by the service's configured deployer; that deployer becomes the contract arbiter.
4. After deployment, verify the contract address and transaction hash from the verified receipt.
5. Confirm `arbiter()` returns the deployer address.
6. Confirm `bountyCount()` is `0` and `EXPIRY` is `7 days`.
7. Confirm the contract accepts ETH through `createBounty(bytes32)` and emits `BountyCreated`.
8. Confirm award and refund behavior only after a real test bounty is created on Sepolia if needed.
