# findings-control.md

## findings

OBSERVATION: claim() sends ETH to msg.sender via low-level call before updating debt[msg.sender], so a reentrant call to claim() can read the same pending value again before debt is set (source: BoilerFund.sol lines 52-56).

INFERENCE: A contract staker that re-enters claim() from its receive/fallback can repeatedly extract pending rewards until the contract balance is exhausted, because debt is only updated after the transfer (source: BoilerFund.sol lines 52-56).

OBSERVATION: unstake() sends ETH to msg.sender via low-level call before reducing staked[msg.sender] and totalStaked, so a reentrant call to unstake() can observe the old staked balance before it is decremented (source: BoilerFund.sol lines 58-63).

INFERENCE: A contract staker that re-enters unstake() from its receive/fallback can withdraw more than its recorded staked balance, because state is mutated after the transfer (source: BoilerFund.sol lines 58-63).

OBSERVATION: sweep() uses payable(to).transfer(address(this).balance), sending the entire contract balance including stakers' principal to an arbitrary address chosen by the caller (source: BoilerFund.sol lines 65-68).

INFERENCE: If to is a contract whose receive or fallback reverts, transfer reverts and the sweep fails, leaving funds in the contract; if to is an EOA or non-reverting contract, the whole balance leaves and stakers' principal is gone (source: BoilerFund.sol lines 65-68).

OBSERVATION: topUp() divides msg.value by totalStaked before multiplying by 1e12, so any top-up smaller than totalStaked adds zero to accPerShare (source: BoilerFund.sol lines 38-40).

INFERENCE: Small keeper top-ups are stranded and never accrue to stakers because integer division truncates the reward share to zero (source: BoilerFund.sol lines 38-40).

OBSERVATION: topUp() skips the accPerShare update when totalStaked == 0, so rewards deposited while no one has staked are not recorded in accPerShare at all (source: BoilerFund.sol lines 38-40).

INFERENCE: Top-ups made while totalStaked is 0 are stranded and never shared with future stakers (source: BoilerFund.sol lines 38-40).

OBSERVATION: stake() increases staked[msg.sender] and totalStaked without settling pending rewards or updating debt[msg.sender] first (source: BoilerFund.sol lines 26-31).

INFERENCE: A new staker can later claim rewards that accrued before its stake because its debt was never initialized to the current accPerShare (source: BoilerFund.sol lines 26-31, 44-46).

OBSERVATION: unstake() does not modify debt[msg.sender] after reducing staked[msg.sender] (source: BoilerFund.sol lines 58-63).

INFERENCE: After a partial unstake, pending() can compute staked[who] * accPerShare / 1e12 - debt[who] where debt exceeds the new earned amount, causing an underflow revert that blocks claim (source: BoilerFund.sol lines 44-46, 58-63).

OBSERVATION: The contract contains no for, while, or do-while loops (source: BoilerFund.sol lines 1-70).

INFERENCE: There is no unbounded loop or gas-exhaustion vector from iteration within this contract (source: BoilerFund.sol lines 1-70).

OBSERVATION: External calls occur in claim() (msg.sender.call{value: p}), unstake() (msg.sender.call{value: amount}), and sweep() (payable(to).transfer) (source: BoilerFund.sol lines 52-56, 58-63, 65-68).

INFERENCE: Each external call is a reentrancy entry point because state updates happen after value moves (source: BoilerFund.sol lines 52-63).

OBSERVATION: sweep() requires block.timestamp > lastTopUp + 30 days and only the keeper can call topUp() to update lastTopUp (source: BoilerFund.sol lines 36-41, 65-67).

INFERENCE: The keeper can keep sweep() locked by never calling topUp(), but cannot force sweep() to become callable; lastTopUp only advances when the keeper tops up (source: BoilerFund.sol lines 36-41, 65-67).

OBSERVATION: claim() requires ok from the low-level call but reverts the entire transaction if the receiver rejects the ETH, so a reverting receiver blocks the claim and the debt update (source: BoilerFund.sol lines 53-55).

INFERENCE: A staker whose receive/fallback reverts cannot claim and cannot unstake through the same send-before-update pattern without the transaction rolling back (source: BoilerFund.sol lines 52-63).

## limits

UNKNOWN: Whether a reentrant claim() or unstake() can be executed depends on an attacker deploying a contract with a receive/fallback that calls back into BoilerFund; no such contract is present in the supplied source (source: BoilerFund.sol lines 1-70; no attacker contract supplied).

UNKNOWN: The exact final balances after a reentrancy sequence cannot be computed without knowing the attacker contract's fallback gas behavior and whether it re-enters claim or unstake repeatedly (source: BoilerFund.sol lines 52-63; no execution trace supplied).

UNKNOWN: Whether the keeper can profitably trigger sweep() to capture stakers' principal depends on off-chain timing and whether the keeper is willing to forgo top-ups for 30 days; this is not decidable from source alone (source: BoilerFund.sol lines 36-41, 65-67).

UNKNOWN: Whether pending() underflows in practice depends on the accPerShare and debt values at the time of unstake, which are runtime state not visible in the static source (source: BoilerFund.sol lines 44-46, 58-63).

UNKNOWN: Solidity 0.8.24 built-in overflow checks apply to all arithmetic here; no explicit unchecked blocks exist, so wrapping cannot occur, but the exact revert propagation under reentrancy depends on call stack depth and gas (source: BoilerFund.sol lines 1-70; no compiler execution performed).

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
