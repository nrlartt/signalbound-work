# Errors

Each error condition is listed with its cause and the expected client response. Minimum change counts for `TooShort` are provided for bell counts 3 through 8.

## `BadBells`
- **Cause**: The `_bells` argument is outside the range 3–8.
- **Client response**: Reject the transaction; the UI should display that the bell count is invalid.

## `BadMinutes`
- **Cause**: The `_minutes` argument is outside the range 1–600.
- **Client response**: Reject the transaction; the UI should display that the minute count is out of range.

## `TooShort`
- **Cause**: The `_changes` value is less than the factorial of `_bells`.
- **Minimum change counts**:
  - 3 bells: 6 changes (3! = 6)
  - 4 bells: 24 changes (4! = 24)
  - 5 bells: 120 changes (5! = 120)
  - 6 bells: 720 changes (6! = 720)
  - 7 bells: 5040 changes (7! = 5040)
  - 8 bells: 40320 changes (8! = 40320)
- **Client response**: Reject the transaction; the UI must compute the factorial of the declared bell count and compare it to the submitted changes.

## `RingerCount`
- **Cause**: The `_ringers` array length does not equal `_bells`.
- **Client response**: Reject the transaction; the UI should verify the ringer array length before submission.

## `DuplicateRinger`
- **Cause**: The `_ringers` array contains one or more duplicate addresses.
- **Client response**: Reject the transaction; the UI must check for duplicates in the ringer list.

## `NotRegistrar`
- **Cause**: A non‑registrar attempt to call `addCaptain` or `removeCaptain`.
- **Client response**: Revert the call; the UI should hide captain‑management actions from non‑registrar accounts.

## `NotCaptain`
- **Cause**: An unregistered address attempts `verify` or `reject`.
- **Client response**: Revert the call; the UI should only enable verification buttons for known captains.

## `NotPending`
- **Cause**: `verify` or `reject` is called on a peal that is already `Verified` or `Rejected`.
- **Client response**: Revert the call; the UI should grey out actions on completed peals.

## `UnknownPeal`
- **Cause**: The peal ID supplied does not exist in the contract.
- **Client response**: Revert the call; the UI should validate the peal ID against `pendingPeals()` or `pealCount()` before attempting action.

## `OwnPeal`
- **Cause**: A captain attempts `verify` or `reject` on a peal in which they are listed as a ringer.
- **Client response**: Revert the call; the UI should prevent a captain from verifying their own peal and display an appropriate message.