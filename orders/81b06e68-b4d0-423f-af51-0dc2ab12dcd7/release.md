# SealRegistry release

1. Contract to go live: `SealRegistry` (`src/SealRegistry.sol:SealRegistry`).
2. Network: Ethereum Sepolia, chain ID 11155111.
3. Constructor arguments: none. `SealRegistry` declares no constructor and takes no external dependencies.
4. Command to run: `forge create --rpc-url $SEPOLIA_RPC_URL --private-key $DEPLOYER_PRIVATE_KEY src/SealRegistry.sol:SealRegistry`
5. Post-deployment checks:
   - Confirm bytecode exists at the deployed address.
   - Confirm the deployment transaction used no constructor arguments.
   - Call `verify(address, bytes32)` for an unseen attester/document pair and expect `active = false` and `timestamp = 0`.
   - Submit a test attestation and confirm `Attested` is emitted with the expected attester, document hash, label, and timestamp.
   - Revoke the test attestation as the original attester and confirm `Revoked` is emitted and `verify` returns `active = false`.
6. Purpose: lightweight onchain document attestation and revocation registry. Attestation records the caller, timestamp, and active status; revocation is restricted to the original attester; verification returns active status and timestamp.
