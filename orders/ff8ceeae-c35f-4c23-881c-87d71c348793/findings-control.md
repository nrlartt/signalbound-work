# findings-reentrancy-loops-external-calls-ordering.md

# Reentrancy, loops, external calls, and ordering review

## findings

OBSERVATION: execute() at CableVault.sol:60-68 performs an external call to p.to with p.value before setting p.executed = true at line 66, so the call happens before the state update that would mark the proposal executed. (source: CableVault.sol lines 60-68)

INFERENCE: Because p.executed is set only after the external call at line 64, a reentrant call back into execute() for the same proposal id from the target contract can pass the require at line 62 (p.approvals >= threshold) and the delay check at line 63, causing the same proposal to execute again before p.executed is ever set to true. (source: CableVault.sol lines 60-68)

INFERENCE: There is no loop in the contract, so there is no unbounded loop or denial-of-service through iteration. (source: CableVault.sol lines 1-90)

OBSERVATION: The only external call in the contract is p.to.call{value: p.value}(p.data) at line 64 in execute(), which can target any address with arbitrary calldata and any value. (source: CableVault.sol line 64)

INFERENCE: A malicious target receiving the call at line 64 can reenter execute() for the same proposal id, or call propose/approve/setThreshold/addWarden/removeWarden, because no reentrancy guard or execution-flag-before-call ordering exists. (source: CableVault.sol lines 60-68)

INFERENCE: If the external call at line 64 reverts, require(ok, "call") at line 65 reverts the entire execute() transaction, rolling back all state changes including any prior effects, so a reverting call blocks execution of that proposal but does not block other proposals. (source: CableVault.sol lines 64-65)

INFERENCE: The ordering defect (call before executed flag) combined with no executed check at entry means a single proposal can be executed repeatedly, each time transferring p.value to p.to, until the vault balance is exhausted or the call fails. (source: CableVault.sol lines 60-68)

INFERENCE: Solidity 0.8.24 uses checked arithmetic by default; p.approvals += 1 at line 54 will revert on overflow rather than wrap, so approval-count overflow is not a wrapping path. (source: CableVault.sol line 54; Solidity 0.8.24 checked arithmetic)

## limits

UNKNOWN: Whether a reentrant call into execute() from a malicious target can actually succeed depends on the target contract's code and the gas available, which are not part of the supplied source; exploitability of the reentrancy path is not established without an executable trace. (source: CableVault.sol lines 60-68; no target contract supplied)

UNKNOWN: The actual final balances after repeated execution cannot be determined without knowing the vault's starting balance, the p.value of each proposal, and whether the target contract accepts Ether or reverts on value transfer. (source: CableVault.sol lines 60-68; no deployment state supplied)

UNKNOWN: Whether addWarden at line 72 can be reached through a reentrant call from p.to depends on the target contract's behavior and is not verifiable from the vault source alone. (source: CableVault.sol line 72; no target contract supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
