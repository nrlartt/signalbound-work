# Errors

This page lists the failure conditions for CultureBank.

## NoStrain

Reverted by `deposit` when `strainHash` is zero.

## BadKind

Reverted by `deposit` unless `kind` is one of:

- 1 mesophilic
- 2 thermophilic
- 3 mould
- 4 smear

## BadTemp

Reverted by `deposit` unless `50 ≤ tempTenths ≤ 550`.

## AlreadyBanked

Reverted by `deposit` if the `strainHash` already exists.

## UnknownDeposit

Reverted by `cite` or `record` when the deposit number does not exist.

## Open questions

- The brief does not state whether these are Solidity custom errors, `require` messages or another revert mechanism.
- The brief does not state whether error messages include additional data such as the offending value.
- The brief does not state how a front end should decode or display these errors.