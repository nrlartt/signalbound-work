# BadgirReadings Release

1. Contract to deploy: BadgirReadings.
2. Network: Ethereum Sepolia.
3. Chain ID: 11155111.
4. Constructor arguments: none. `constructorArguments` is an empty array.
5. Command to run: deploy the compiled BadgirReadings artifact with no constructor arguments using the service's configured deployer.
6. Deployer and initial towerArchivist: 0x9628BF1D2995D2BEffC856412d671042Ea48704e.
7. After deployment, verify the contract address and bytecode, then call `towerCount()`, `getTower()`, `readingCount()`, and `getReading()` against known data.
8. Register towers with `registerTower`, configure monitors with `setMonitor`, add readings with `addReading`, and retire towers with `retireTower` as needed.
9. Confirm retired towers reject new readings while remaining readable.
10. Bind the website to the deployed contract address and test it over public JSON-RPC, including an empty archive and RPC errors.

The contract is not claimed to be already deployed by this release package.