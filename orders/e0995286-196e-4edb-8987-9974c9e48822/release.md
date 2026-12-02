# Release — StrandBank CoilLayer

## Contract

**CoilLayer** — StrandBank coil registry on Ethereum Sepolia. Files coils with a hash, lay type, and fathoms; attaches notes to filed coils; reads stored entries; returns total note count. No owner, no payable functions, no constructor arguments.

## Deployment steps (in order)

1. Confirm the compiled artifact `CoilLayer` from `src/CoilLayer.sol` is the artifact to deploy.
2. Target network: Ethereum Sepolia (chain ID 11155111).
3. Constructor arguments: none (`constructorArguments: []`).
4. Deployer account: the verified order payer `0x9628BF1D2995D2BEffC856412d671042Ea48704e` signs the creation transaction with their own wallet.
5. Run the deployment command with Foundry, for example:
   ```bash
   forge create src/CoilLayer.sol:CoilLayer \
     --rpc-url <SEPOLIA_RPC_URL> \
     --account <PAYER_ACCOUNT_NAME> \
     --constructor-args \
     --verify
   ```
   Replace `<SEPOLIA_RPC_URL>` and `<PAYER_ACCOUNT_NAME>` with your own values. No private key, mnemonic, or credential is included in this release.
6. Record the verified deployment address and creation transaction hash in `deploy.json`.

## Post-deployment checks

- Confirm the creation transaction is confirmed on Ethereum Sepolia.
- Verify the contract address matches the recorded deployment address.
- Call `total()` and expect `0`.
- Call `coilCount()` and expect `0`.
- Confirm no owner is set and no payable functions exist.

## What this step did not do

This step did not perform the onchain deployment to Ethereum Sepolia and did not record a verified deployment address or creation transaction hash. Those belong to a later step.