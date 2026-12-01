# Function reference

This page describes every function in the CultureBank interface, with inputs, outputs and failure conditions.

## deposit(bytes32 strainHash, uint8 kind, uint16 tempTenths)

### Inputs

- `strainHash`: the `bytes32` hash identifying the culture strain
- `kind`: the culture kind as a `uint8`
- `tempTenths`: the temperature in tenths of a degree Celsius as a `uint16`

### Outputs

- Returns a deposit number from 1

### Failures

- Reverts `NoStrain` for a zero hash
- Reverts `BadKind` unless `kind` is 1 mesophilic, 2 thermophilic, 3 mould or 4 smear
- Reverts `BadTemp` unless `50 ≤ tempTenths ≤ 550`
- Reverts `AlreadyBanked` if the `strainHash` exists

### Example

A call with a nonzero hash, `kind` equal to 2 and `tempTenths` equal to 325 creates a new deposit and returns its deposit number. The exact number depends on how many deposits already exist.

## cite(uint256 n)

### Inputs

- `n`: the deposit number

### Outputs

- No return value is stated

### Failures

- Reverts `UnknownDeposit` if the deposit number does not exist

### Behaviour

Increments the citation counter for deposit `n` and emits `Cited`.

## record(uint256 n)

### Inputs

- `n`: the deposit number

### Outputs

- depositor
- time
- strainHash
- kind
- tempTenths
- citations

### Failures

- Reverts `UnknownDeposit` if the deposit number does not exist

### Open questions

- The brief does not state the order in which these values are returned.
- The brief does not state whether they are returned as individual values or as a struct.
- The brief does not state the type of `time`.

## count()

### Inputs

- None

### Outputs

- The deposit count

### Failures

- None stated

### Open questions

- The brief does not state the return type of `count()`.

## ethers v6 example

Code samples use ethers v6.

```javascript
import { ethers } from 'ethers';

const contract = new ethers.Contract(address, abi, provider);
const tx = await contract.deposit(strainHash, kind, tempTenths);
const receipt = await tx.wait();
```

### Open questions

- The brief does not state the contract address or ABI source.
- The brief does not state which provider or signer to use.