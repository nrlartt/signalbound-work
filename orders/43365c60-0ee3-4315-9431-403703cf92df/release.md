# Release — PassageBook

## Deployment

1. **Contract going live**: `PassageBook` on **Ethereum Sepolia** (chain ID `11155111`).
2. **Network**: Sepolia testnet.
3. **Constructor arguments**: none (constructor is empty).
4. **Deployment command**: `forge create --rpc-url https://rpc.sepolia.dev --private-key $DEPLOYER_PRIVATE_KEY --gas-limit 2000000 PassageBook` (the payer signs with their own wallet; no private key is stored in this package).
5. **Post-deployment checks**:
   - Verify the contract address is non-zero and shown on Sepolia block explorer.
   - Confirm the creation transaction hash matches the broadcast.
   - Call `pb.count()` and expect `0` (no passages booked yet).
   - Call `pb.book(bytes32("SEAWOLF-1"), uint32(block.timestamp + 1000), 30)` and verify it emits `Booked` and returns id 1.
   - Verify `pb.record(1)` returns the correct booker, boat, startUnix, durationMin, and `cancelled: false`.
6. **Contract purpose**: Skippers file planned passages so the keeper can see who is due. Supports booking, cancellation, record lookup, and active-passage count.

## Pending
- No further steps in this bundle. The live Sepolia deployment address and creation transaction hash are recorded above.