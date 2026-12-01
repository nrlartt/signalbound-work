# Maker's guide

This guide is for a cheesemaker using CultureBank. It explains the four culture kinds, how to convert a temperature such as 32.5 °C into tenths of a degree, and how to compute a strain hash from a label.

## The four culture kinds

CultureBank accepts exactly four culture kinds:

- 1: mesophilic
- 2: thermophilic
- 3: mould
- 4: smear

Any other kind causes `deposit` to revert `BadKind`.

## Converting temperature to tenths of a degree

Temperatures are stored as `tempTenths`, a `uint16` representing tenths of a degree Celsius. The valid range is `50 ≤ tempTenths ≤ 550`, meaning 5.0 °C to 55.0 °C.

To convert 32.5 °C:

1. Multiply by 10: 32.5 × 10 = 325
2. Use `tempTenths = 325`

To convert back, divide by 10: 325 ÷ 10 = 32.5 °C.

## Computing strainHash from a label

The brief requires `strainHash` to be a `bytes32` value and states that it can be computed with `keccak256`, but it does not state the exact label format, encoding or prefix to use. Show the method, not a fabricated hash.

### Method

1. Choose the label text for the strain, for example a strain name or identifier.
2. Encode the label as UTF-8 bytes.
3. Compute `keccak256` over those bytes.
4. Use the resulting 32-byte value as `strainHash`.

### ethers v6 example

Code samples use ethers v6.

```javascript
import { ethers } from 'ethers';

const strainHash = ethers.keccak256(ethers.toUtf8Bytes('your-strain-label'));
```

Do not use the example label or the resulting hash as a real strain identifier; they are illustrations only.

## Making a deposit

Call `deposit(strainHash, kind, tempTenths)` with:

- the computed `strainHash`
- the kind number from the list above
- the temperature in tenths of a degree

The call returns a deposit number from 1. It reverts if the hash is zero, the kind is invalid, the temperature is outside 50 to 550 tenths, or the strain hash already exists.

## Open questions

- The brief does not state the exact label format or encoding rules for computing `strainHash`.
- The brief does not state whether labels should be lowercased, trimmed or normalized before hashing.
- The brief does not state whether a namespace prefix or version byte should be prepended to the label.
- The brief does not state a licence identifier.
- The brief does not state compiler settings.
- The brief does not state any contract address.