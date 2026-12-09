# PropLoans borrower guide

This guide is for a touring company borrowing theatre props. Code samples use ethers v6.

## Choosing a loan length

Use borrow(uint256 propId, uint16 days_) to borrow an available prop. Choose a whole number of days between 1 and 30. A value outside that range reverts with BadDays.

```js
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);
const tx = await contract.borrow(1, 7);
await tx.wait();
```

## Checking isOverdue and dueAt

Call isOverdue(uint256 id) to see whether a prop is overdue. Call propOf(uint256 id) to read dueAt, the time by which the prop must be returned.

```js
const overdue = await contract.isOverdue(1);
const [name, borrower, dueAt] = await contract.propOf(1);
console.log(overdue, dueAt.toString());
```

## What a strike means

Returning a prop after dueAt with giveBack adds one strike. Check strikesOf(address) to see your strike count.

```js
const strikes = await contract.strikesOf("0x...");
console.log(strikes.toString());
```

## Three strikes lead to a ban

When you have three or more strikes, borrow reverts with Banned. You cannot borrow again until the keeper clears your strikes.

## Asking the keeper to clear strikes

The keeper calls clearStrikes(address who) to clear strikes for an address. Contact the keeper and ask them to submit that transaction.

```js
const tx = await contract.connect(keeperSigner).clearStrikes("0x...");
await tx.wait();
```

## Returning a prop

Only the current borrower can return a prop with giveBack(uint256 propId). A non-borrower calling giveBack reverts with NotBorrower.

```js
const tx = await contract.giveBack(1);
await tx.wait();
```

## Open questions

- The licence is not specified.
- Compiler settings are not specified.
- Contract addresses are not specified.