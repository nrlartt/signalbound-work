# CrateTally Reference

This page lists every public function, its parameters, return values, and the reverts that may occur.

## Function: addPicker
```solidity
function addPicker(address picker) external;
```
- **Parameters**: `picker` – the address to register.
- **Reverts**: `AlreadyPicker` if the address is already a picker.
- **Effect**: Emits `PickerAdded`.

## Function: removePicker
```solidity
function removePicker(address picker) external;
```
- **Parameters**: `picker` – the address to deregister.
- **Reverts**: `NotPicker` if the address is not a registered picker.
- **Effect**: Emits `PickerRemoved`. History of logged crates survives removal.

## Function: log
```solidity
function log(address picker, uint16 crates) external;
```
- **Parameters**:
  - `picker` – must be a registered picker.
  - `crates` – number of crates filled; zero reverts `ZeroCrates`.
- **Reverts**:
  - `NotPicker` if `picker` is not registered.
  - `ZeroCrates` if `crates` is 0.
  - `DailyCap(uint16 remaining)` if the picker’s current day total would exceed 200.
- **Effect**: Adds `crates` to the picker’s current day total (computed as `block.timestamp / 86400`). Emits `Logged`.

## Function: correct
```solidity
function correct(address picker, uint32 day, uint16 crates) external;
```
- **Parameters**:
  - `picker` – the picker whose entry is being replaced.
  - `day` – the day number being corrected.
  - `crates` – the new total for that day (still capped at 200 via `DailyCap`).
- **Reverts**:
  - `NotPicker` if `picker` is not registered.
  - `TooOld` if the correction is attempted more than 7 days after the target day.
- **Effect**: Replaces the day’s total with `crates`; emits `Corrected`.

## Function: cratesOn
```solidity
function cratesOn(address picker, uint32 day) external view returns (uint16);
```
- **Parameters**:
  - `picker` – the registered picker.
  - `day` – a day number.
- **Returns**: the crate count for that picker on that day.

## Function: seasonTotal
```solidity
function seasonTotal(address picker) external view returns (uint16);
```
- **Parameters**: `picker` – the registered picker.
- **Returns**: the sum of all crate counts logged for that picker across all days.

## Function: bestDay
```solidity
function bestDay(address picker) external view returns (uint32 day, uint16 crates);
```
- **Parameters**: `picker` – the registered picker.
- **Returns**: a tuple `(day, crates)` where `crates` is the highest single-day total for that picker. If multiple days share the same highest total, the earliest day wins the tie.

## Function: isPicker
```solidity
function isPicker(address account) external view returns (bool);
```
- **Parameters**: `account` – any address.
- **Returns**: `true` if `account` is a registered picker.

## Function: pickerCount
```solidity
function pickerCount() external view returns (uint256);
```
- **Returns**: the number of registered pickers.

---

*All reverts are documented in the errors page. All code samples in this project use ethers v6.*
