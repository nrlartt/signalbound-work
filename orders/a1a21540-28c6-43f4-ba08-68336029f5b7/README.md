# PropLoans

PropLoans tracks theatre props lent to touring companies.

## What PropLoans does

The contract holds no ETH and nothing is payable. The deployer is the keeper. The keeper adds props with addProp, and any address can borrow an available prop for one to thirty days with borrow. The current borrower returns a prop with giveBack. Returning after dueAt adds one strike. The keeper clears strikes with clearStrikes.

## Functions

- addProp(bytes32 name): keeper-only, adds a prop and returns an id starting from 1.
- borrow(uint256 propId, uint16 days_): borrows an available prop for 1-30 days.
- giveBack(uint256 propId): returns a prop by the current borrower.
- clearStrikes(address who): keeper-only, clears strikes for an address.
- propOf(uint256 id): view, returns name, borrower and dueAt.
- strikesOf(address): view, returns strike count.
- onLoanCount(): view, returns the number of props on loan.
- propCount(): view, returns the number of props.
- isOverdue(uint256 id): view, reports whether a prop is overdue.

## Events

- PropAdded(uint256 indexed id, bytes32 name)
- Borrowed(uint256 indexed id, address indexed borrower, uint40 dueAt)
- Returned(uint256 indexed id, address indexed borrower, bool late)
- StrikesCleared(address indexed who)

## Errors

- NotKeeper: a non-keeper called a keeper-only function.
- BadDays: days outside 1-30.
- OnLoan: the prop is already on loan.
- UnknownProp: the prop id does not exist.
- Banned: the borrower has three or more strikes.
- NotBorrower: a non-borrower tried to return the prop.

## Files

- docs/reference.md: every function with inputs, outputs and reverts.
- docs/errors.md: one section per error with cause and client reaction.
- docs/events.md: how a client subscribes, including filtering Borrowed by borrower.
- docs/borrower-guide.md: guide for a touring company.

## Open questions

- The licence is not specified.
- Compiler settings are not specified.
- Contract addresses are not specified.

## How to read this set

Start with docs/borrower-guide.md if you are a touring company. Use docs/reference.md for exact function behaviour. Use docs/errors.md to handle reverts. Use docs/events.md to listen to on-chain activity.