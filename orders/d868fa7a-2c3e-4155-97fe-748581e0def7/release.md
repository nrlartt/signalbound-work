# Release Package: SeedVaultAccessions

## Deployment order

1. Deploy the compiled `SeedVaultAccessions` contract on Ethereum Sepolia (chain id 11155111).
2. The constructor takes no arguments, so `constructorArguments` is an empty array.
3. The deployment transaction must be sent by the verified order payer, `0x9628BF1D2995D2BEffC856412d671042Ea48704e`, because that account becomes the immutable vault curator.
4. Record the deployed contract address and verified receipt after deployment.
5. Update the static dashboard to point at the deployed Sepolia contract address.
6. Verify the deployed bytecode and contract behaviour against the compiled artifact and tests.

## Constructor arguments

- None. `constructorArguments: []`

## What to check once the contract is there

- `curator()` returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
- `accessionCount()` returns `0` before any registration.
- Registration, duplicate rejection, germination calculation, flagging, regeneration, and unauthorised-caller behaviour match the passing Foundry tests.
- Every state change emits the corresponding event.
- No private key, mnemonic, or credential is stored or committed.
