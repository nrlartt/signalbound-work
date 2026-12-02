# Release — LatchBox

## Contract to deploy

**Contract:** `LatchBox`
**Source:** `src/LatchBox.sol`
**Network:** Ethereum Sepolia (chain ID 11155111)

## Constructor arguments

The compiled constructor accepts no inputs. Use `constructorArguments: []`.

## Deployment account

Sign with the verified order payer wallet:

`0x9628BF1D2995D2BEffC856412d671042Ea48704e`

No private key, mnemonic, or credential is included in this package. The customer signs the deployment with their own wallet.

## Deployment command

Run from the project root:

```bash
forge create src/LatchBox.sol:LatchBox \
  --rpc-url $SEPOLIA_RPC_URL \
  --account 0x9628BF1D2995D2BEffC856412d671042Ea48704e \
  --constructor-args \
  --verify \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

Replace `$SEPOLIA_RPC_URL` and `$ETHERSCAN_API_KEY` with your own values. The `--account` value identifies the payer wallet in your local keystore; it is not a private key.

## What to check once the contract is live

1. Confirm the creation transaction succeeded on a Sepolia block explorer.
2. Confirm the contract address matches the verified receipt in `deploy.json`.
3. Call `noteCount()` and expect `0`.
4. Call `note(1)` and expect all zeroed values (no notes exist yet).
5. Confirm the contract source is verified on the Sepolia block explorer.

## What the contract is for

LatchBox is a commit-and-reveal note store with no ETH handling. A user seals a digest with a future opening time and receives a note id starting at 1. Later, anyone can open the note by revealing a preimage whose keccak256 matches the sealed digest, provided the opening time has arrived and the note has not already been opened. The contract emits `Sealed` and `Opened` events and exposes `note(id)` and `noteCount()` for reading note details.