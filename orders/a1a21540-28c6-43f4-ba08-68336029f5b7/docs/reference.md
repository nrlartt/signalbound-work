# PropLoans reference

This page describes every function with inputs, outputs and reverts. Code samples use ethers v6.

## Constructor

The constructor takes no arguments. The deployer is the keeper.

## addProp(bytes32 name)

### Inputs

- name: bytes32, the prop name.

### Outputs

- id: uint256, the new prop id. ids start from 1.

### Reverts

- NotKeeper: the caller is not the keeper.

### Behaviour

Adds a prop and returns its id.

### ethers v6 example

```js
const contract = new ethers.Contract(address, abi, provider);
const tx = await contract.connect(keeperSigner).addProp(ethers.utf8ToBytes32("lantern"));
const receipt = await tx.wait();
```

## borrow(uint256 propId, uint16 days_)

### Inputs

- propId: uint256, the prop to borrow.
- days_: uint16, the loan length in days, 1-30.

### Outputs

None.

### Reverts

- BadDays: days_ is not between 1 and 30.
- OnLoan: the prop is already on loan.
- UnknownProp: the prop id does not exist.
- Banned: the borrower has three or more strikes.

### Behaviour

Lets any address borrow an available prop. Sets dueAt = now + days_ days.

### ethers v6 example

```js
const tx = await contract.borrow(1, 7);
await tx.wait();
```

## giveBack(uint256 propId)

### Inputs

- propId: uint256, the prop to return.

### Outputs

None.

### Reverts

- NotBorrower: the caller is not the current borrower.
- UnknownProp: the prop id does not exist.

### Behaviour

Returns the prop by the current borrower. Returning after dueAt adds one strike.

### ethers v6 example

```js
const tx = await contract.giveBack(1);
await tx.wait();
```

## clearStrikes(address who)

### Inputs

- who: address, the address whose strikes are cleared.

### Outputs

None.

### Reverts

- NotKeeper: the caller is not the keeper.

### Behaviour

Clears strikes for the given address.

### ethers v6 example

```js
const tx = await contract.connect(keeperSigner).clearStrikes("0x...")
await tx.wait();
```

## propOf(uint256 id)

### Inputs

- id: uint256, the prop id.

### Outputs

- name: bytes32
- borrower: address
- dueAt: uint256

### Reverts

None stated.

### Behaviour

View function returning the prop name, current borrower and due time.

### ethers v6 example

```js
const [name, borrower, dueAt] = await contract.propOf(1);
```

## strikesOf(address)

### Inputs

- address: the address to check.

### Outputs

- strike count: uint256

### Reverts

None stated.

### Behaviour

View function returning the number of strikes.

### ethers v6 example

```js
const strikes = await contract.strikesOf("0x...");
```

## onLoanCount()

### Inputs

None.

### Outputs

- count: uint256

### Reverts

None stated.

### Behaviour

View function returning the number of props on loan.

### ethers v6 example

```js
const count = await contract.onLoanCount();
```

## propCount()

### Inputs

None.

### Outputs

- count: uint256

### Reverts

None stated.

### Behaviour

View function returning the number of props.

### ethers v6 example

```js
const count = await contract.propCount();
```

## isOverdue(uint256 id)

### Inputs

- id: uint256, the prop id.

### Outputs

- overdue: bool

### Reverts

None stated.

### Behaviour

View function reporting whether the prop is overdue.

### ethers v6 example

```js
const overdue = await contract.isOverdue(1);
```

## Open questions

- The licence is not specified.
- Compiler settings are not specified.
- Contract addresses are not specified.