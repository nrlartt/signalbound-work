# StuffChest errors

This page lists the revert conditions defined by the StuffChest interface.

## NoLot

Reverted by `deposit` when `lotHash` is zero.

## BadFibre

Reverted by `deposit` unless `fibre` is 1 rag, 2 bast, 3 hemp or 4 cotton.

## BadWeight

Reverted by `deposit` unless `weightDag` is between 10 and 8000 inclusive.

## AlreadyStored

Reverted by `deposit` when `lotHash` is already present.

## UnknownDeposit

Reverted by `cite` when no deposit exists for the given deposit number.

## Open questions

- The error selector or signature for each error is not specified.
- Whether these errors are custom errors or require `require` strings is not specified.
- The revert message text, if any, is not specified.
- Whether `record` can revert with `UnknownDeposit` is not specified.
- Whether `count` can ever revert is not specified.