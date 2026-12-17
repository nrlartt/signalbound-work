# PressRoles

A small role registry for the Cindervale Print Cooperative. It holds no ETH and no tokens, imports nothing, and has no inheritance, assembly or libraries.

## Administrator

The deployer becomes the administrator (`ADMIN`, immutable). Admin cannot be transferred.

## Roles

- **EDITOR** = `keccak256("EDITOR")`
- **PRINTER** = `keccak256("PRINTER")`
- **COURIER** = `keccak256("COURIER")`

Any other role value is rejected with `UnknownRole`.

## Expiry

`grant(subject, role, expiresAt)` takes a unix timestamp. **`expiresAt == 0` means the grant never expires.** A non-zero value must be strictly after the current block time: `expiresAt <= block.timestamp` (including a value equal to the current block time) reverts `BadExpiry`, so the smallest valid expiry is `block.timestamp + 1`. A role is active while `block.timestamp < expiresAt`; at `expiresAt` it has ended. The boundary is covered by `test_expiry_ends_role`.

## Behaviour notes

- `hasRole` is true only while the role is granted and unexpired.
- Granting a role that is still active reverts `AlreadyGranted`. Granting over an expired grant renews it.
- `revoke` (admin) and `renounce` (the subject) work on any granted entry, including an expired one that has not been cleared, and revert `NotGranted` otherwise.
- `holders(role)` counts subjects whose grant has not been revoked or renounced; expired grants still count until cleared.
- Events: `Granted`, `Revoked`, `Renounced`.

## Commands

    forge build
    forge test
