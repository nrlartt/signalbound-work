# StuffChest reference

This page describes each function in the StuffChest interface with its inputs, outputs and failures. Code samples use ethers v6.

## deposit(bytes32 lotHash, uint8 fibre, uint16 weightDag)

### Inputs

- `lotHash`: the keccak256 hash of the lot label
- `fibre`: one of 1 rag, 2 bast, 3 hemp, 4 cotton
- `weightDag`: the weight in decagrams, between 10 and 8000 inclusive

### Outputs

- A deposit number from 1

### Failures

- Reverts `NoLot` when `lotHash` is zero
- Reverts `BadFibre` unless `fibre` is 1, 2, 3 or 4
- Reverts `BadWeight` unless `weightDag` is between 10 and 8000 inclusive
- Reverts `AlreadyStored` when `lotHash` is already present

### ethers v6 example

```ts
const tx = await stuffChest.deposit(lotHash, 3, 250);
const receipt = await tx.wait();
```

## cite(uint256 n)

### Inputs

- `n`: the deposit number

### Outputs

- Raises the citation counter for deposit `n`

### Failures

- Reverts `UnknownDeposit` when no deposit exists for `n`

### ethers v6 example

```ts
const tx = await stuffChest.cite(1);
const receipt = await tx.wait();
```

## record(uint256 n)

### Inputs

- `n`: the deposit number

### Outputs

- depositor
- time
- lotHash
- fibre
- weightDag
- citations

### Failures

- None stated in the brief

### ethers v6 example

```ts
const [depositor, time, lotHash, fibre, weightDag, citations] = await stuffChest.record(1);
```

## count()

### Inputs

- None

### Outputs

- How many deposits exist

### Failures

- None stated in the brief

### ethers v6 example

```ts
const total = await stuffChest.count();
```

## Open questions

- The return type of `deposit` is not specified beyond "a deposit number from 1".
- Whether `cite` returns a value is not specified.
- The exact type and unit of `time` returned by `record` is not specified.
- The exact type of `citations` returned by `record` is not specified.
- Whether `record` reverts when `n` exceeds `count()` is not specified.
- Whether `count` can ever return zero after deposits exist is not specified.
- Any view or pure mutability annotations are not specified.