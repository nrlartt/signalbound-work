# Reference

This page lists every function, its inputs, outputs, and the revert conditions that apply.

## `addCaptain(address _captain)`
- **Modifier**: Only the registrar may call this.
- **Effect**: Adds `_captain` to the captain set.
- **Revert**: If called by anyone other than the registrar, the call reverts with `NotRegistrar`.

## `removeCaptain(address _captain)`
- **Modifier**: Only the registrar may call this.
- **Effect**: Removes `_captain` from the captain set.
- **Revert**: If called by anyone other than the registrar, the call reverts with `NotRegistrar`.

## `submit(uint8 _bells, uint32 _changes, uint16 _minutes, address[] _ringers)`
- **Who may call**: Anyone.
- **Input validation**:
  - `_bells` must be between 3 and 8 inclusive; otherwise reverts with `BadBells`.
  - `_changes` must be at least `_bells` factorial; otherwise reverts with `TooShort`.
  - `_minutes` must be between 1 and 600 inclusive; otherwise reverts with `BadMinutes`.
  - `_ringers` must contain exactly one ringer per bell position; otherwise reverts with `RingerCount`.
  - `_ringers` must contain no duplicate addresses; otherwise reverts with `DuplicateRinger`.
- **Output**: Returns a peal ID starting from 1, with state `Pending`.
- **Emits**: `Submitted` event.

## `verify(uint256 _pealId)`
- **Who may call**: A registered captain.
- **Revert conditions**:
  - If the caller is not a registered captain, reverts with `NotCaptain`.
  - If the peal is not in `Pending` state, reverts with `NotPending`.
  - If the peal ID does not exist, reverts with `UnknownPeal`.
  - If the caller is one of the ringers of that peal, reverts with `OwnPeal`.
- **Effect**: Changes the peal state to `Verified` and increments `pealsRung` for each ringer.
- **Emits**: `Verified` event.

## `reject(uint256 _pealId)`
- **Who may call**: A registered captain.
- **Revert conditions**: Same as `verify` except the peal state becomes `Rejected` and no `pealsRung` increment occurs.
- **Emits**: `Rejected` event.

## `pealOf(uint256 _pealId)`
- **View**: Returns `(address submitter, uint8 bells, uint32 changes, uint16 minutes, uint8 state, address checkedBy)`.

## `ringersOf(uint256 _pealId)`
- **View**: Returns `address[]` of the ringers for that peal.

## `pealsRung(address _ringer)`
- **View**: Returns `uint256` count of verified peals that _ringer has participated in.

## `pendingPeals()`
- **View**: Returns an ascending `uint256` list of peal IDs currently in `Pending` state.

## `pealCount()`
- **View**: Returns `uint256` total number of peals ever submitted.