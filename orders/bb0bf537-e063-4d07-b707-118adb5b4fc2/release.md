# Release: CheckInBeacon on Ethereum Sepolia

1. Contract to go live: `CheckInBeacon` from `src/CheckInBeacon.sol`.
2. Network: Ethereum Sepolia, chain ID 11155111.
3. Constructor arguments: none. The compiled constructor takes no external dependencies.
4. Deployment command: deploy the compiled `CheckInBeacon` artifact with `constructorArguments: []` using the service's configured deployer.
5. Post-deployment checks:
   - Confirm the deployed bytecode matches the compiled `CheckInBeacon` artifact.
   - Call `getStatus(address)` for a known address and confirm it returns `lastCheckInDay = 0`, `currentStreak = 0`, `bestStreak = 0`, and `totalCheckIns = 0` before any check-in.
   - Call `checkIn(bytes32)` from a test account and confirm it emits `CheckedIn(address indexed user, uint32 streak, uint32 bestStreak, bytes32 noteHash, uint64 timestamp)` with streak `1` and bestStreak `1`.
   - Call `getStatus(address)` again and confirm the same account now has `lastCheckInDay = block.timestamp / 1 days`, `currentStreak = 1`, `bestStreak = 1`, and `totalCheckIns = 1`.
6. Purpose: `CheckInBeacon` is a lightweight onchain daily check-in and streak beacon. It records per-user daily check-ins, tracks current and best streaks, counts total check-ins, prevents duplicate check-ins within the same UTC day, and emits check-in events.