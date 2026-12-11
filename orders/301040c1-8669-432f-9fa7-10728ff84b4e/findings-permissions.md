# findings-permissions.md

# Permissions findings — access control specialist

OBSERVATION: The constructor sets `keeper = msg.sender`, so the deployer is the sole keeper and there is no function to change or renounce keeper. (source: BoilerFund.sol line 12)

OBSERVATION: `topUp()` requires `msg.sender == keeper` before crediting rewards; any other caller reverts with "keeper". (source: BoilerFund.sol line 33)

OBSERVATION: `sweep()` requires `msg.sender == keeper` before transferring the entire contract balance to `to`; any other caller reverts with "keeper". (source: BoilerFund.sol line 73)

OBSERVATION: `stake()`, `claim()`, `unstake()` and `pending()` have no role check and are open to any caller. (source: BoilerFund.sol lines 22, 44, 56, 68)

OBSERVATION: `sweep()` takes `address(this).balance` in full, including stakers' principal, and sends it to `to` with no whitelist or amount cap. (source: BoilerFund.sol line 75)

OBSERVATION: `sweep()` is gated by `block.timestamp > lastTopUp + 30 days`, so the keeper can make it available simply by never calling `topUp()` again after the initial 30-day quiet period. (source: BoilerFund.sol lines 74, 39)

INFERENCE: The keeper is a unilateral trust boundary: keeper alone can top up rewards and can sweep all funds, while every other function is permissionless. (source: BoilerFund.sol lines 12, 33, 73)

INFERENCE: Because `sweep()` transfers the whole balance and has no reentrancy guard, a contract `to` can re-enter `sweep()` via its fallback before the outer call finishes; since `sweep()` does not zero any state, the second `address(this).balance` may still be positive and transfer again until the balance is exhausted. (source: BoilerFund.sol line 75)

INFERENCE: A keeper who never tops up after deployment satisfies the 30-day condition and can then sweep stakers' principal, so the liveness of staked funds depends entirely on keeper inaction. (source: BoilerFund.sol lines 39, 74-75)

UNKNOWN: Whether any off-chain or governance mechanism constrains the keeper's choice of `to` in `sweep()` cannot be established from the source; no such mechanism is present. (source: BoilerFund.sol lines 73-75; reviewed all functions)

UNKNOWN: Whether the initial deployer/keeper is an EOA, a multisig, or a time-locked contract cannot be established from the source; the constructor only records `msg.sender`. (source: BoilerFund.sol line 12)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

This angle covers only access control: who may call each function, which paths skip authorization, and the keeper's powers. It does not cover reward accounting precision, reentrancy mechanics beyond the sweep re-entry observation, or the claim/unstake debt underflow lane, which belong to other specialists.
