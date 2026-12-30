# Release Package: JacquardCardArchive

## Deployment target

1. Contract to go live: `JacquardCardArchive` (`src/JacquardCardArchive.sol`).
2. Network: Ethereum Sepolia.
3. Chain ID: `11155111`.

## Constructor arguments

The compiled constructor takes no arguments, so the deployment transaction sends an empty constructor argument list:

- `constructorArguments`: `[]`

## Deployment command

Deploy the compiled `JacquardCardArchive` artifact to Ethereum Sepolia using the service's configured deployer. The deployer becomes `archiveCurator`.

## Accounts and roles required before deployment

- Deployer / `archiveCurator`: `0x9628BF1D2995D2BEffC856412d671042Ea48704e`

No private key, mnemonic, or credential is included in this release package.

## Checks after deployment

1. Confirm the deployed contract address and verified receipt recorded by the service.
2. Call `archiveCurator()` and confirm it equals `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
3. Call `patternCount()` and confirm it returns `0` before any registration.
4. Register a test pattern with a unique non-zero `bytes8` code, a title of 1 to 48 bytes, and a hook count from 100 to 1200.
5. Confirm `getPattern(code)` returns the registered values and `isSealed` is `false`.
6. Authorise a cataloguer, add cards with positions starting at 1 and increasing by exactly one, and confirm `cardCount(code)` and `getCard(code, position)`.
7. Confirm `liftedHooks(code, position)` counts the set bits in the 32-bit mask.
8. Seal the pattern and confirm further `addCard` calls revert with `Sealed`.
9. Confirm events `PatternRegistered`, `CardAdded`, `PatternSealed`, and `CataloguerSet` are emitted as expected.

## Purpose

`JacquardCardArchive` archives Jacquard loom patterns and their punched cards for a textile museum. The curator registers patterns, authorises cataloguers, adds ordered cards with 32-bit hook masks, and can seal patterns. Views expose pattern and card data, including the number of lifted hooks on each card.

## Follow-up steps

1. Record the verified deployment receipt and deployed address.
2. Build and bind the self-contained web viewer to the deployed address.
3. Perform the final independent review of the complete delivery before payment release.
