# Release package: GalleryInspectionBoard

## Contract to deploy

- Contract: `GalleryInspectionBoard`
- Network: Ethereum Sepolia
- Chain ID: 11155111

## Constructor arguments

1. `inspector_` (`address`): `0x9628BF1D2995D2BEffC856412d671042Ea48704e`

## Deployment command

Run the service's configured Foundry deployment workflow for `src/GalleryInspectionBoard.sol:GalleryInspectionBoard` on Ethereum Sepolia, passing the constructor argument above in order.

## Checks after deployment

- Confirm the deployment transaction receipt is verified and records the deployed contract address.
- Call `inspector()` and confirm it returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
- Call `statusOf(1)` through `statusOf(5)` and confirm each returns `Open`.
- Call `openCount()` and confirm it returns `5`.
- Confirm each gallery has an empty note and `updatedAt` of `0`.
- Confirm only the inspector can call `setStatus` and that status changes store the timestamp and emit `GalleryStatusChanged`.

## Purpose

GalleryInspectionBoard tracks the inspection status of five galleries numbered 1 to 5. Only the inspector may mark a gallery as Open, Restricted, or Closed with a note of at most 80 bytes. Each change stores the timestamp and emits an event. Galleries start as Open.
