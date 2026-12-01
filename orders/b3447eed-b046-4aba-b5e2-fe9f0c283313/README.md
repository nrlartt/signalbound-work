# CultureBank

CultureBank is a Solidity contract that records microbial culture deposits. A depositor supplies a strain hash, a culture kind and a temperature in tenths of a degree Celsius. Each accepted deposit receives a deposit number starting at 1. Deposits can be cited, and each deposit keeps a citation count. Anyone can inspect a deposit by its number.

## Interface

The contract exposes exactly these functions:

- `deposit(bytes32 strainHash, uint8 kind, uint16 tempTenths)` returns a deposit number from 1
- `cite(uint256 n)` increments the citation counter and emits `Cited`
- `record(uint256 n)` returns depositor, time, strainHash, kind, tempTenths and citations
- `count()` returns the deposit count

## Events

- `Deposited(uint256 indexed n, bytes32 indexed strainHash, address depositor)`
- `Cited(uint256 indexed n, address citer)`

## Failures

- `NoStrain` when `strainHash` is zero
- `BadKind` unless `kind` is 1, 2, 3 or 4
- `BadTemp` unless `50 ≤ tempTenths ≤ 550`
- `AlreadyBanked` if `strainHash` already exists
- `UnknownDeposit` when `cite` or `record` is called for a nonexistent deposit number

## Code samples

Code samples use ethers v6 and say so.

## Licence, compiler settings and addresses

Not specified.

## Open questions

- The brief does not state a licence identifier.
- The brief does not state compiler settings such as Solidity version or optimizer options.
- The brief does not state any contract address.
- The brief states no owner, no constructor arguments and nothing payable, but does not state how deployment is performed.
- The brief does not state the return type of `count()`.
- The brief does not state whether `record` returns values in the listed order or as a named struct.
- The brief does not state whether `Deposited` and `Cited` are the only events or whether additional events may exist.
- The brief does not state how a front end should subscribe to events beyond the event signatures themselves.

## Related pages

- `docs/reference.md` — every function with inputs, outputs and failures
- `docs/errors.md` — failure conditions
- `docs/events.md` — how a front end would subscribe
- `docs/makers-guide.md` — culture kinds, temperature conversion and strain hash computation