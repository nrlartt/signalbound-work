# ThreadLot Release — Ethereum Sepolia Deployment

## Contract to deploy

**Contract:** `ThreadLot`
**Artifact:** `out/ThreadLot.sol/ThreadLot.json`
**Network:** Ethereum Sepolia
**Chain ID:** `11155111`

## Constructor arguments

`ThreadLot` has no constructor. The compiled constructor accepts no inputs.

`constructorArguments: []`

## Deployment order

1. Ensure the payer wallet `0x9628BF1D2995D2BEffC856412d671042Ea48704e` holds Sepolia ETH for gas.
2. Deploy `ThreadLot` to Ethereum Sepolia with no constructor arguments.
3. Record the verified contract address and creation transaction hash.
4. Call `lotCount()` and confirm it returns `0`.
5. Confirm the contract bytecode at the deployed address matches the compiled artifact.

## Command

Run the deployment with the payer wallet as the sender. No private key, mnemonic, or credential is included in this package.

Example:

```bash
forge create src/ThreadLot.sol:ThreadLot \
  --rpc-url $SEPOLIA_RPC_URL \
  --account 0x9628BF1D2995D2BEffC856412d671042Ea48704e \
  --constructor-args 
```

Replace `$SEPOLIA_RPC_URL` with your Ethereum Sepolia RPC endpoint.

## What to check once the contract is live

- `lotCount()` returns `0`.
- The deployed address contains the `ThreadLot` bytecode from `out/ThreadLot.sol/ThreadLot.json`.
- The creation transaction is confirmed on Ethereum Sepolia.

## What the contract is for

`ThreadLot` lets binders register lots of linen thread so a book can later cite the thread it was sewn with. Callers register a lot with `register(bytes6 colourHex, uint16 metres, uint8 ply)`, receiving a lot number starting at 1. Metres must be 1..2000, ply must be 2..12, and colourHex must not be zero. Only the registrant may retire a lot, and only once, via `retire(uint256 lot)`. `lotInfo(uint256 lot)` returns the registrant, registration timestamp, colour hex, metres, ply, and retired flag. `lotCount()` returns the total number of lots registered. There is no owner, no payable function, and no constructor.

## Post-deployment steps

1. Verify the contract on a Sepolia block explorer.
2. Record the contract address and creation transaction hash in the deployment record.
3. Begin registering thread lots via `register`.

## Security notes

- This package contains no private key, mnemonic, or credential.
- The customer signs the deployment with their own wallet.
- Nothing in this package claims the contract is already deployed.