# Math Findings

## findings

OBSERVATION: `postBond()` computes `uint256 qty = msg.value / bondPrice;` using integer division. (source: PneumaticVaultBond.sol, line 21)
INFERENCE: Any ETH remainder that is not an exact multiple of `bondPrice` is retained by the contract and is not refunded to the depositor. (source: PneumaticVaultBond.sol, line 21)
OBSERVATION: `setBondPrice(uint256 nextPrice)` allows `bondPrice` to be set to `0`. (source: PneumaticVaultBond.sol, lines 15-18)
INFERENCE: A zero `bondPrice` makes `msg.value / bondPrice` in `postBond()` revert due to division by zero. (source: PneumaticVaultBond.sol, lines 17 and 21)
OBSERVATION: `forfeitBond()` and `withdrawBond()` transfer `qty * bondPrice` using the current `bondPrice`. (source: PneumaticVaultBond.sol, lines 32 and 41)
INFERENCE: Bonds recorded at one `bondPrice` can be settled at a later `bondPrice`, so the ETH value associated with a recorded bond quantity is not fixed at deposit time. (source: PneumaticVaultBond.sol, lines 21, 32, and 41)
OBSERVATION: `qty` in `forfeitBond()` and `withdrawBond()` is caller-supplied and is not derived from a prior deposit amount. (source: PneumaticVaultBond.sol, lines 28 and 36)
INFERENCE: Large caller-supplied `qty` values can make `qty * bondPrice` exceed the uint256 range and revert under Solidity 0.8 checked arithmetic. (source: PneumaticVaultBond.sol, lines 32 and 41)
OBSERVATION: `bondsOf` and `totalBonds` are updated by addition and subtraction without an explicit invariant check between them. (source: PneumaticVaultBond.sol, lines 23, 24, 30, 31, 39, 40, 47, and 48)
INFERENCE: From this angle alone, the source does not prove that `totalBonds` always equals the sum of all `bondsOf` entries after arbitrary sequences of calls. (source: PneumaticVaultBond.sol, lines 23, 24, 30, 31, 39, 40, 47, and 48)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether the contract's ETH balance is sufficient for all possible `qty * bondPrice` settlements could not be established from the supplied source alone. (source: PneumaticVaultBond.sol, lines 20-43; no balance or external state provided)
UNKNOWN: Whether `bondedAt[msg.sender] = uint64(block.timestamp)` can truncate or wrap for any reachable timestamp could not be established from the supplied source alone. (source: PneumaticVaultBond.sol, line 25; no timestamp-range proof provided)