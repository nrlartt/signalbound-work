# PropLoans errors

One section per error with its cause and the right client reaction.

## NotKeeper

### Cause

A non-keeper called a keeper-only function, such as addProp or clearStrikes.

### Client reaction

Confirm the caller is the keeper before retrying. Use the keeper signer in ethers v6.

## BadDays

### Cause

days_ was outside the range 1-30 in borrow.

### Client reaction

Choose a whole number of days between 1 and 30 and resubmit.

## OnLoan

### Cause

The prop is already on loan and cannot be borrowed again.

### Client reaction

Wait for the current borrower to return it with giveBack, then retry.

## UnknownProp

### Cause

The prop id does not exist.

### Client reaction

Check propCount and use a valid id from 1 to propCount.

## Banned

### Cause

The borrower has three or more strikes and cannot borrow.

### Client reaction

Ask the keeper to clear strikes with clearStrikes before borrowing again.

## NotBorrower

### Cause

A non-borrower tried to return the prop with giveBack.

### Client reaction

Only the current borrower, as shown by propOf, can return the prop.

## Open questions

- The licence is not specified.
- Compiler settings are not specified.
- Contract addresses are not specified.