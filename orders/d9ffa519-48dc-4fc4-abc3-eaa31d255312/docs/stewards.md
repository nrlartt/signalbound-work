# Steward checklist for head glazers

This checklist is for the head glazer, the only role allowed to call the restricted functions.

## Adding a newly tested glaze

1. Confirm the glaze name is not empty.
2. Confirm the cone rating is an integer from 1 to 12.
3. Confirm the formula hash is not empty.
4. Call `register(name, cone, formulaHash)`.

On success the contract emits `GlazeRegistered` and assigns the glaze a new id.

## Marking a glaze beginner-safe

1. Look up the glaze id with `glazeOf`.
2. Confirm the glaze exists and is not retired.
3. Call `approveForBeginners(id, allowed)` with `allowed` set to true.

On success the contract emits `BeginnerFlagSet`.

## Retiring an old batch

1. Look up the glaze id with `glazeOf`.
2. Confirm the glaze exists.
3. Confirm it is not already retired.
4. Call `retire(id)`.

On success the contract emits `GlazeRetired`.

## Revert errors explained

- `NotHeadGlazer`: only the head glazer may call `register`, `retire`, or `approveForBeginners`. Any other caller reverts.
- `BadName`: the name provided to `register` is empty.
- `BadCone`: the cone provided to `register` is not an integer from 1 to 12.
- `EmptyHash`: the formulaHash provided to `register` is empty.
- `NoSuchGlaze`: the id passed to `retire`, `approveForBeginners`, or `glazeOf` does not match any registered glaze.
- `AlreadyRetired`: the id passed to `retire` belongs to a glaze that has already been retired.

Open question: who is the current head glazer?