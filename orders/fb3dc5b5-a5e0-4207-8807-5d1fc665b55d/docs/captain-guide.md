# Captain's Guide

This guide is for tower captains who need to verify or reject peals. It walks through a full verification with a worked example, explains how to check ringers against the band, and clarifies when and why a captain cannot verify their own peal.

## Verification Worked Example

Suppose a peal has been submitted with ID `42`, 5 bells, 120 changes, 10 minutes, and the following ringers:
```
[0xAlice, 0xBob, 0xCharlie, 0xDiana, 0xEve]
```
The peal is currently `Pending`. Captain `0xFrank` wishes to verify it.

1. **Check the peal state** – call `pealOf(42)` to confirm the state is `Pending` (value 0).
2. **Confirm the captain is registered** – ensure `0xFrank` was added via `addCaptain` by the registrar.
3. **Call `verify(42)`** – the contract changes the state to `Verified` (value 1) and increments `pealsRung` for each of the five ringers.
4. **Observe the `Verified` event** – the event emits `id=42` and `captain=0xFrank`.
5. **Verify the increment** – call `pealsRung(0xAlice)` and expect the returned count to have increased by 1, and similarly for the other ringers.

## Checking Ringers Against the Band

Before calling `verify`, a captain should confirm that the five addresses in `ringersOf(pealId)` match the expected band for that tower. If any address is unexpected, the captain may wish to reject the peal instead of verifying it. The contract does not enforce a band list; it is the captain's responsibility to know which ringers belong to their tower.

## When to Reject
A captain should reject a peal if:
- The ringer list does not match the tower's expected band.
- The submitted changes are insufficient for the bell count (the submitter will have already received `TooShort`, but a captain may reject on moral grounds).
- The peal was submitted by the captain themselves and they wish to disown it.
- Any other irregularity is detected in the submission.

## Why a Captain Cannot Verify Their Own Peal

The contract explicitly reverts `verify` or `reject` with `OwnPeal` if the caller is listed among the peal's ringers. This prevents a captain from claiming a peal they personally rang in, ensuring that verified peals reflect independent confirmation from other tower members. If a captain needs to record a peal they rang in, they must either have another captain verify it, or the peal must be submitted without their address in the ringer list.

## Summary for Captains
- Always confirm the peal is `Pending` before acting.
- Confirm the caller is a registered captain.
- Never attempt `verify` on a peal where you appear in the ringer list.
- Use `ringersOf` to cross‑check the band before verifying.
- Reject rather than verify if the ringer configuration is wrong for your tower.