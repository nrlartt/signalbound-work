# CrateTally Errors

Each error section explains what triggers the revert and how a client should respond.

## Error: NotPicker
- **Trigger**: Calling `log`, `correct`, `addPicker` (indirectly) or `removePicker` with an address that is not a registered picker.
- **Client response**: Verify that the address returned `true` from `isPicker` before calling the function.

## Error: ZeroCrates
- **Trigger**: Calling `log` with `crates` equal to 0.
- **Client response**: Supply a non-zero crate count.

## Error: DailyCap
- **Trigger**: Calling `log` would cause the picker’s current day total to exceed 200 crates.
- **Remaining figure**: The error payload includes the number of crates still available for that day (`200 - currentTotal`). Clients may read this value to decide whether to proceed or to log a partial amount.
- **Client response**: Check the remaining capacity before calling `log`; if only a partial amount can be logged, do so, or wait for the next day.

## Error: TooOld
- **Trigger**: Calling `correct` more than 7 days after the target day.
- **Client response**: Ensure the call occurs within the 7‑day window after the day being corrected. If the window has closed, the only recourse is to log the correct value on the current day.

---

*No other errors are defined in the contract. All function signatures and revert conditions are listed in the reference page.

---

*Generated from the paid brief for CrateTally.*
