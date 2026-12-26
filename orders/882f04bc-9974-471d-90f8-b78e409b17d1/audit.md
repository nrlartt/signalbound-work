# PneumaticVaultBond Audit

## Findings (worst first)

1. Inspector custody and authority concentration
OBSERVATION: `inspector` is assigned once in the constructor and no function changes it afterward. (source: PneumaticVaultBond.sol, lines 11-13)
OBSERVATION: `setBondPrice` and `forfeitBond` are the only functions guarded by `require(msg.sender == inspector, "only inspector")`. (source: PneumaticVaultBond.sol, lines 15-17 and 28-29)
OBSERVATION: `forfeitBond` sends `qty * bondPrice` ETH directly to `payable(inspector)` and has no recipient parameter, cap, or separate treasury destination. (source: PneumaticVaultBond.sol, lines 28-33)
INFERENCE: A compromised or malicious inspector can direct forfeited bond value to itself without an on-chain limit or independent approval, and authority cannot be rotated or recovered on-chain. (source: PneumaticVaultBond.sol, lines 11-13, 15-17, 28-33)
UNKNOWN: Whether the inspector is an EOA, multisig, or contract, and whether off-chain governance constrains its actions, could not be established from the supplied source. (source: supplied source only; no deployment or governance context provided)

2. Mutable bond price creates pricing mismatch and insolvency risk
OBSERVATION: `setBondPrice(uint256 nextPrice)` is callable by the inspector and assigns `bondPrice = nextPrice` with no minimum/maximum, timelock, or relation to existing deposits. (source: PneumaticVaultBond.sol, lines 15-18)
OBSERVATION: `postBond()` prices credited units using the current `bondPrice` at posting time, while `withdrawBond()` and `forfeitBond()` compute ETH transfers as `qty * bondPrice` using the current `bondPrice` at execution time. (source: PneumaticVaultBond.sol, lines 6, 20-26, 28-34, 36-43)
OBSERVATION: The contract tracks `totalBonds` and per-address `bondsOf` but does not track total deposited ETH or per-bond backing. (source: PneumaticVaultBond.sol, lines 6-9, 20-26, 28-34, 36-43)
INFERENCE: Because no per-deposit price is stored, a price change between posting and later withdrawal/forfeiture changes the ETH amount computed for the same `qty`; if `bondPrice` rises above effective backing, the formula can compute a payout larger than the ETH originally associated with those units. (source: PneumaticVaultBond.sol, lines 6, 15-18, 20-26, 28-34, 36-43)
UNKNOWN: Actual contract ETH balance, historical price changes, caller roles, and any concrete transaction sequence showing realized arbitrage, insolvency, or loss were not available. (source: supplied PneumaticVaultBond source only; no runtime state, transaction history, tests, deployment data, or reviewed proof record provided)

3. Lock bypass and delegation timestamp defects
OBSERVATION: `delegateBond` checks `bondsOf[msg.sender] >= qty`, decrements sender balance and increments recipient balance, makes no external call, and does not update `bondedAt` for either address. (source: PneumaticVaultBond.sol, lines 46-50)
OBSERVATION: `postBond` sets `bondedAt[msg.sender] = uint64(block.timestamp)`. (source: PneumaticVaultBond.sol, line 25)
OBSERVATION: `withdrawBond` requires `block.timestamp >= bondedAt[msg.sender] + 2 days`. (source: PneumaticVaultBond.sol, line 37)
INFERENCE: Delegating to an address with `bondedAt == 0` can make the lock condition immediately satisfiable, and delegation can move bonds without preserving the original lock timestamp; top-up via `postBond` also resets `bondedAt`. (source: PneumaticVaultBond.sol, lines 21-25, 37, 46-50)
UNKNOWN: No reviewed runtime proof matches this supplied source, so no executed reentrancy path, rollback path, or cross-function sequence was established. (source: supplied brief evidence policy; no reviewed runtime proof provided; no independent PoC)

4. Unrefunded ETH remainder on integer division
OBSERVATION: `postBond()` computes `uint256 qty = msg.value / bondPrice;` using integer division and does not compute or refund `msg.value % bondPrice`. (source: PneumaticVaultBond.sol, lines 20-26)
INFERENCE: When `msg.value` is not an exact multiple of `bondPrice`, the remainder wei is not credited as a bond unit and no refund path is present in this function, so that remainder remains in the contract balance under this code path. (source: PneumaticVaultBond.sol, lines 20-26)
UNKNOWN: Whether any off-chain or external mechanism refunds remainders could not be established from the supplied source. (source: supplied source only; no external contract or process provided)

5. Zero bond price can disable posting
OBSERVATION: `setBondPrice(uint256 nextPrice)` allows `bondPrice` to be set to `0`. (source: PneumaticVaultBond.sol, lines 15-18)
OBSERVATION: `postBond()` computes `qty = msg.value / bondPrice`. (source: PneumaticVaultBond.sol, line 21)
INFERENCE: A zero `bondPrice` makes `msg.value / bondPrice` in `postBond()` revert due to division by zero. (source: PneumaticVaultBond.sol, lines 17 and 21)
UNKNOWN: Whether inspector operations or governance prevent setting `bondPrice` to zero could not be established from the supplied source. (source: supplied source only; no operations context provided)

6. Checked arithmetic can revert settlement paths
OBSERVATION: `forfeitBond()` and `withdrawBond()` transfer `qty * bondPrice` using the current `bondPrice`. (source: PneumaticVaultBond.sol, lines 32 and 41)
OBSERVATION: `qty` in `forfeitBond()` and `withdrawBond()` is caller-supplied and is not derived from a prior deposit amount. (source: PneumaticVaultBond.sol, lines 28 and 36)
OBSERVATION: The contract uses Solidity `^0.8.24`, and the arithmetic is not inside `unchecked` blocks. (source: PneumaticVaultBond.sol, lines 2, 20-26, 28-34, 36-43)
INFERENCE: Large caller-supplied `qty` values can make `qty * bondPrice` exceed the uint256 range and revert under Solidity 0.8 checked arithmetic; source alone does not establish a successful wraparound. (source: PneumaticVaultBond.sol, lines 2, 28-34, 36-43)
UNKNOWN: Whether the contract's ETH balance is sufficient for all possible `qty * bondPrice` settlements could not be established from the supplied source alone. (source: PneumaticVaultBond.sol, lines 20-43; no balance or external state provided)

## What could not be checked
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief evidence policy; no reviewed runtime proof provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
