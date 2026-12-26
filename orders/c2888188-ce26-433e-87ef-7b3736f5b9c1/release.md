# PolarWindowHook Release Package

Deploy `PolarWindowHook` to Ethereum Sepolia (chain ID 11155111).

The hook is bound to the Uniswap v4 PoolManager at `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.

Constructor arguments, in order:

1. `_manager` (`address`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
2. `_governor` (`address`): `0x9628BF1D2995D2BEffC856412d671042Ea48704e`
3. `_zeroForOneOnly` (`bool`): `true`

The governor account must exist and be controlled by the station governor before deployment. The hook declares only the `beforeSwap` permission bit (`0x0080`), so it must be deployed to an address whose low 14 bits are `0x0080` using a mined CREATE2 salt.

Command to run:

`forge create --rpc-url <sepolia-rpc> --constructor-args 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 0x9628BF1D2995D2BEffC856412d671042Ea48704e true src/PolarWindowHook.sol:PolarWindowHook`

After deployment, verify that the deployed address has low 14 bits `0x0080`, that `governor()` returns the governor address, that `zeroForOneOnly()` is `true`, and that `getHookPermissions()` enables only `beforeSwap`.

The contract is a Uniswap v4 hook for Ny-Alesund Stratospheric Ozone Station telemetry pools. It enforces a governor-controlled directional gate, allowing swaps only in the approved direction and reverting reverse swaps while locked.
