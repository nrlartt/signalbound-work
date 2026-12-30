# RadiocarbonLabBook release

1. Deploy `RadiocarbonLabBook` to Ethereum Sepolia (chain id 11155111).
2. Constructor arguments: none (`constructorArguments: []`).
3. The deployment transaction sender becomes `labDirector`.
4. After deployment, verify the contract address and bytecode/receipt recorded by the service.
5. Check `labDirector()` returns the deployer address `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
6. Check `sampleCount()` returns `0`.
7. Register a test sample as labDirector and confirm `SampleRegistered` is emitted.
8. Confirm pretreatment, rejection, analyst authorisation and result submission behave according to the verified tests.
9. Bind the dashboard to the deployed address in a later step.
