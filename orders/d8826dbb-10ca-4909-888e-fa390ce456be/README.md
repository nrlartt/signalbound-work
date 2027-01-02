# DepositBox

A clean ETH checkpoint deposit box. Users deposit ETH via `deposit()` and withdraw via `withdraw(uint256 amount)`. The owner can `pause()`/`unpause()` the box.

## Property

The fuzz suite (`test/DepositBoxFuzz.t.sol`) verifies across bounded fuzzed deposit/withdraw amounts:
1. Deposits increase user balance and contract balance identically.
2. Withdrawals reduce user balance and contract balance identically.
3. Over-withdrawal above balance always reverts.
4. Deposits and withdrawals revert while paused and succeed once unpaused.

## Limits of the Fuzz Properties

The fuzz properties do not prove:
- Reentrancy safety or behavior under reentrant calls.
- Multi-user interaction, ordering, or concurrent depositor behavior.
- Gas usage, DoS resistance, or performance under adversarial inputs.
- Formal correctness or a mathematical proof of the contract.
