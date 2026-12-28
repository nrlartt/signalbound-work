# DomeShowLedger Release

## Deployment order

1. Deploy `DomeShowLedger` to Ethereum Sepolia (chain id 11155111).
2. The constructor takes no arguments.
3. The deployment transaction is sent by the verified order payer, `0x9628BF1D2995D2BEffC856412d671042Ea48704e`, which becomes `domeDirector`.
4. Record the deployed contract address and verified deployment receipt.

## Command to run

```bash
forge create --rpc-url <sepolia-rpc> --private-key <deployer-private-key> src/DomeShowLedger.sol:DomeShowLedger
```

## Checks after deployment

- Confirm the deployed bytecode matches the compiled `DomeShowLedger` artifact.
- Call `domeDirector()` and confirm it equals `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
- Call `showCount()` and confirm it returns `0` before any show is logged.
- Optionally call `logShow` with a valid show code, audience count, and duration, then verify `ShowLogged` and `getShow(0)`.

## Purpose

`DomeShowLedger` permanently records planetarium dome shows, including show code, audience count, duration, presenter, and start timestamp.
