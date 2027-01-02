# PiggyBankVault

Time-locked ETH savings vault. `deposit(uint64 unlockTime)` creates/tops up a balance with monotonic unlockTime. `withdraw(uint256 amount)` allowed only when `block.timestamp >= unlockTime`.

Property tested: premature withdraw always reverts; post-unlock withdraw reduces balances exactly; over-withdrawal reverts; totalDeposits - totalWithdrawals == vault balance.

## What this does not prove

The fuzz suite does not establish guarantees outside its tested properties, including: reentrancy safety or behavior of arbitrary receiver contracts; gas costs, gas limits, or denial-of-service resistance; correctness under compiler or EVM upgrades; behavior with malformed, zero-value, or adversarial inputs outside the fuzzed ranges; absence of all possible bugs; or security properties not explicitly asserted by the tests.
