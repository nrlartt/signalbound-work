# Economics Findings

## findings

OBSERVATION: `postBond()` computes `qty = msg.value / bondPrice`, requires `qty > 0`, credits `qty` to `bondsOf[msg.sender]`, increments `totalBonds`, and sets `bondedAt[msg.sender]`; it does not compute or refund `msg.value % bondPrice`. (source: supplied PneumaticVaultBond source, lines 20-26)
INFERENCE: When `msg.value` is not an exact multiple of `bondPrice`, the remainder wei is not credited as a bond unit and no refund path is present in this function, so that remainder remains in the contract balance under this code path. (source: supplied PneumaticVaultBond source, lines 20-26)

OBSERVATION: `setBondPrice(uint256 nextPrice)` is callable by the `inspector` and assigns `bondPrice = nextPrice` with no minimum/maximum, timelock, or relation to existing deposits. (source: supplied PneumaticVaultBond source, lines 15-18)
OBSERVATION: `postBond()` prices credited units using the current `bondPrice` at posting time, while `withdrawBond()` and `forfeitBond()` compute ETH transfers as `qty * bondPrice` using the current `bondPrice` at execution time. (source: supplied PneumaticVaultBond source, lines 6, 20-26, 28-34, 36-43)
INFERENCE: Because unit crediting and later payout/forfeiture both use the mutable current `bondPrice` and no per-deposit price is stored, a price change between posting and later withdrawal/forfeiture changes the ETH amount computed for the same `qty`; this is an economic mismatch risk visible from source, but a realized gain or loss depends on execution context not present here. (source: supplied PneumaticVaultBond source, lines 6, 15-18, 20-26, 28-34, 36-43)

OBSERVATION: The contract tracks `totalBonds` and per-address `bondsOf` but does not track total deposited ETH or per-bond backing. (source: supplied PneumaticVaultBond source, lines 6-9, 20-26, 28-34, 36-43)
OBSERVATION: `withdrawBond()` sends `qty * bondPrice` to the caller after decrementing balances and reverts on transfer failure with `"withdraw fail"`; `forfeitBond()` sends `qty * bondPrice` to the inspector after decrementing balances and reverts on transfer failure with `"forfeit fail"`. (source: supplied PneumaticVaultBond source, lines 28-34, 36-43)
INFERENCE: If `bondPrice` is increased above the effective ETH backing of previously credited units, the formula `qty * bondPrice` can compute a payout larger than the ETH originally associated with those units; whether such a payout completes, partially depletes available balance, or reverts is not established from source alone. (source: supplied PneumaticVaultBond source, lines 6-9, 15-18, 20-26, 28-34, 36-43)

OBSERVATION: The contract uses Solidity `^0.8.24`, and the arithmetic in `postBond()`, `forfeitBond()`, and `withdrawBond()` is not inside `unchecked` blocks. (source: supplied PneumaticVaultBond source, lines 2, 20-26, 28-34, 36-43)
INFERENCE: Under Solidity 0.8 checked arithmetic, overflow/underflow in these operations would revert rather than wrap, and the explicit `require(ok, ...)` transfer checks would revert on failed ETH transfer; therefore source alone does not establish a successful wraparound or a completed transfer after a failed/underflowed accounting step. (source: supplied PneumaticVaultBond source, lines 2, 28-34, 36-43)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Actual contract ETH balance, historical price changes, caller roles, and any concrete transaction sequence showing realized arbitrage, insolvency, or loss were not available. (source: supplied PneumaticVaultBond source only; no runtime state, transaction history, tests, deployment data, or reviewed proof record provided)
UNKNOWN: Whether `setBondPrice` changes can be ordered around `postBond()` or `withdrawBond()` in a specific deployment environment (e.g., mempool ordering or privileged timing) was not established. (source: supplied PneumaticVaultBond source only; no execution environment or ordering evidence provided)
UNKNOWN: Whether the inspector is trusted, malicious, compromised, or operationally constrained was not established. (source: supplied PneumaticVaultBond source only; no governance/operations context provided)
UNKNOWN: Lock/delegation behavior and access-control/custody implications outside the economics/pricing angle were not assessed in this note. (source: step 3 assignment scope; only economics/pricing angle reviewed)
