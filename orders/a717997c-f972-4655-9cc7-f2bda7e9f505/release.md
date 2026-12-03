# NameBoard Release — Ethereum Sepolia Deployment

## Contract to deploy

**Contract:** `NameBoard`
**Network:** Ethereum Sepolia
**Chain ID:** `11155111`
**Constructor arguments:** none (`constructorArguments: []`)

## Deployment order

1. Ensure the payer wallet `0x9628BF1D2995D2BEffC856412d671042Ea48704e` controls the signing account and holds Sepolia ETH for gas.
2. Broadcast the NameBoard creation transaction to Ethereum Sepolia using Foundry:
   ```bash
   forge create src/NameBoard.sol:NameBoard \
     --rpc-url $SEPOLIA_RPC_URL \
     --account 0x9628BF1D2995D2BEffC856412d671042Ea48704e \
     --constructor-args \
     --verify \
     --etherscan-api-key $ETHERSCAN_API_KEY
   ```
   Replace `$SEPOLIA_RPC_URL` and `$ETHERSCAN_API_KEY` with your own values. No private key, mnemonic, or credential is included in this release.
3. Record the verified Sepolia contract address and creation transaction hash.

## What to check once the contract is live

- The contract address is verified on Etherscan Sepolia.
- `ownerOf(bytes32(0))` reverts or returns `address(0)` (zero name is not claimable).
- `ownerOf(<any unclaimed name>)` returns `address(0)`.
- `claimCount(<payer address>)` returns `0` before any claims.
- Calling `claim(<name>)` from the payer sets `ownerOf(<name>)` to the payer and increments `claimCount(payer)` to `1`.
- Calling `claim(<same name>)` again reverts with `Taken`.
- Calling `claim(bytes32(0))` reverts with `ZeroName`.
- Calling `transferName(<name>, address(0))` from the owner reverts with `ZeroAddress`.
- Calling `transferName(<name>, <recipient>)` from a non-owner reverts with `NotOwner`.
- A successful `transferName` moves ownership immediately and updates both sender and recipient counts.
- Calling `renounce(<name>)` from a non-owner reverts with `NotOwner`.
- A successful `renounce` sets `ownerOf(<name>)` to `address(0)` and decrements the owner's count, allowing re-claim.
- Events `Claimed`, `Transferred`, and `Renounced` are emitted with the correct indexed parameters.

## What the contract is for

NameBoard is a first-come name registry on Ethereum Sepolia with no ETH handling. Callers claim `bytes32` names, transfer ownership to other addresses, or renounce names to free them for re-claiming. There is no admin, no constructor arguments, and nothing payable.