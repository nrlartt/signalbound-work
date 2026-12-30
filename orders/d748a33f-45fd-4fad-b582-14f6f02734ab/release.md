# Release Package: HoffmannCycleLedger

## Deployment order

1. Deploy `HoffmannCycleLedger` to Ethereum Sepolia (chain ID 11155111).
2. The constructor takes no arguments.
3. Run the deployment command using the configured service deployer:
   `forge create src/HoffmannCycleLedger.sol:HoffmannCycleLedger --rpc-url <sepolia-rpc> --private-key <configured-deployer-key>`
4. Record the deployed contract address and verified receipt.
5. Confirm the deployer address is `kilnMaster`.
6. Confirm all 16 chambers report `Stage.Empty`.
7. Confirm `totalLoaded` and `totalUsable` are both `0`.
8. Appoint any required burners using `appointBurner(address)`.
9. Exercise one complete chamber cycle and verify `ChamberTransition` events.
10. Bind the website to the deployed contract address and verify Sepolia reads.

## Constructor arguments

- None.

## Post-deployment checks

- Contract address is recorded.
- `kilnMaster()` returns the deployer address.
- `chambers(i).stage` is `Empty` for chambers 0 through 15.
- `totalLoaded()` is `0`.
- `totalUsable()` is `0`.
- Burner appointments and chamber transitions behave according to the verified contract.

## Purpose

HoffmannCycleLedger durably records each chamber's firing cycle for a Hoffmann kiln, enforcing the fixed Empty -> Loaded -> Firing -> Cooling -> Empty sequence, brick and temperature validation, the four-chamber firing limit, and cumulative loaded and usable brick totals.
