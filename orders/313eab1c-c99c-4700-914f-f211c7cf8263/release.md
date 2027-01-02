# Release Package: SignalGuestbook

## Contract going live
- Contract: `SignalGuestbook`
- Network: Ethereum Sepolia
- Chain ID: 11155111

## Constructor arguments
- None. `SignalGuestbook` declares no constructor parameters, so `constructorArguments` is `[]`.

## Deploy command
Run the Foundry deployment for the compiled artifact, e.g.:

```sh
forge create src/SignalGuestbook.sol:SignalGuestbook --rpc-url $SEPOLIA_RPC_URL --private-key $DEPLOYER_PRIVATE_KEY
```

(The service's configured deployer executes this step; no private key is stored in this package.)

## Post-deployment checks
1. Confirm the transaction receipt shows successful deployment and record the deployed address.
2. Call `noteCount()` and expect `0`.
3. Call `lastNote(<any address>)` and expect `0`.
4. Post a test note via `postNote("hello")` and confirm `NotePosted` event with id `1`, correct author, message, and timestamp, and `noteCount()` becomes `1`.
5. Verify empty message reverts with `EmptyMessage` and a 161-byte message reverts with `MessageTooLong`.
6. Bind the deployed address into the static web interface (`index.html`/`app.js`) and confirm it reads `noteCount` and recent `NotePosted` logs over public Sepolia JSON-RPC with loading, empty, error, and retry states.

## Purpose
A minimal onchain guestbook on Sepolia: `postNote(string)` enforces 1..160 byte non-empty UTF-8 length, increments `noteCount`, stores `lastNote` per sender, and emits `NotePosted`.
