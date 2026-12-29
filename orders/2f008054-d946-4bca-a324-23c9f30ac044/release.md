# SiltRemovalTally Sepolia release

1. Deploy the compiled `SiltRemovalTally` contract on Ethereum Sepolia.
2. Network: Ethereum Sepolia.
3. Chain ID: 11155111.
4. Constructor arguments: none.
5. The deploying account is the verified order payer `0x9628BF1D2995D2BEffC856412d671042Ea48704e`; because the constructor sets `surveyor = msg.sender`, this account becomes the initial surveyor.
6. Run the deployment transaction using the service's configured deployer.
7. After deployment, check that the contract is reachable on Sepolia and that `surveyor()` returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
8. Check that `clearanceCount()` returns `0` before any records are added.
9. Authorize tally clerks with `authorizeClerk(address)` from the surveyor account.
10. Verify a clerk can call `recordClearance(segment, cubicMetres, bedDepthCm)` and that `segmentTotal(segment)` and `tenDeepestBeds()` reflect the recorded data.
11. Verify `annotateClearance(id, annotation)` updates an entry and that no erase or delete function exists.

This release package does not deploy the contract itself and does not include the website.