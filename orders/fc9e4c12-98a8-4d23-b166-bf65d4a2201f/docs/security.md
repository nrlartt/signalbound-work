# Security Model

## Access control

Each depositor may withdraw only its own balance. There is no admin withdrawal function, so no privileged address can move funds out of the vault. A second depositor cannot withdraw another depositor's balance.

## Lock behaviour

A new deposit extends only that depositor's lock. One depositor's activity does not change another depositor's lock or balance. The lock lasts one day per depositor.

## Reentrancy guard

The contract includes a reentrancy guard to prevent reentrant calls during withdrawal.

## Checks-effects-interactions

The contract follows the checks-effects-interactions pattern: conditions are checked first, state is updated next, and external interaction (the ETH transfer) happens last.

## Limitations

- No deployed address is named, so the contract's on-chain behaviour cannot be verified from this documentation alone.
- The brief does not state the exact reentrancy guard implementation.
- The brief does not state whether the lock uses block.timestamp or block.number.
- The brief does not state whether a withdrawal zeroes the depositor's balance.
- The brief does not state whether a depositor can make repeated withdrawals after the lock expires.

## Open questions

- Is the reentrancy guard a mutex, a nonReentrant modifier, or another pattern?
- What is the exact one-day duration in seconds?
- Is the lock enforced with block.timestamp?
- After a successful withdrawal, is the depositor's balance set to zero?
- Can a depositor withdraw more than once after the lock has passed?
- Are there limits on deposit size or frequency?