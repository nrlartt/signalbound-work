# SolarDispatchCapHook release

1. Contract to deploy: SolarDispatchCapHook.
2. Network: Ethereum Sepolia (chain ID 11155111).
3. PoolManager the hook is bound to: 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543.
4. Constructor arguments:
   - _manager: address = 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543
   - _maxSingleSwap: uint256 = 1000000000000000000
5. Deploy command: use Foundry with a mined CREATE2 salt whose low 14 bits are 0x0080 so the hook address encodes the beforeSwap permission. Example: forge create --rpc-url <sepolia-rpc> --private-key <customer-wallet-key> src/SolarDispatchCapHook.sol:SolarDispatchCapHook --constructor-args 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 1000000000000000000 --salt <mined-salt>.
6. After deployment, verify that the deployed address has low 14 bits 0x0080, that getHookPermissions() enables only beforeSwap, that maxSingleSwap equals 1000000000000000000, and that clearedSwaps is readable. Then record the Sepolia hook address, salt, and transaction hash in README.md.
7. Purpose: limit the maximum single swap size per pool for Ouarzazate Heliostat Solar Tower dispatch-credit pools, protecting evening reserve liquidity.