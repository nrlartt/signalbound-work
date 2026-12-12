# findings-economics.md

## findings

OBSERVATION: The contract holds ETH in its own balance because receive() is payable and execute() sends p.value to p.target via p.target.call{value: p.value}(p.data). (source: GroveCouncil.sol lines 1, 30, 46)

OBSERVATION: execute() has no deadline check, so a proposal can be executed while voting is still open, before the three-day voting window ends. (source: GroveCouncil.sol lines 42-48)

OBSERVATION: execute() sets p.executed = true only after the external call returns, so a target contract that re-enters execute() for the same id can cause the proposal to execute twice, transferring p.value twice. (source: GroveCouncil.sol lines 42-48)

OBSERVATION: execute() requires ok from the external call, so a failed call reverts and leaves p.executed false, meaning the same proposal remains executable forever and can be retried repeatedly. (source: GroveCouncil.sol lines 42-48)

OBSERVATION: Anyone can send ETH directly to the contract via receive() with no access control, adding to the council balance that execute() can forward to proposal targets. (source: GroveCouncil.sol line 30)

OBSERVATION: moveWeight() lets any address with weight transfer weight to another address without checking that the sender still has weight or that the recipient is a member, so weight can be concentrated into an attacker-controlled address. (source: GroveCouncil.sol lines 33-35)

OBSERVATION: propose() requires only weight[msg.sender] > 0, so any address holding weight can propose an arbitrary call with ETH attached. (source: GroveCouncil.sol lines 37-40)

INFERENCE: An attacker who accumulates weight via moveWeight can propose a transfer of the council's entire ETH balance to themselves and execute it immediately because there is no deadline check, draining the contract balance. (source: GroveCouncil.sol lines 33-35, 37-40, 42-48)

INFERENCE: Because executed is set after the external call, a malicious target can re-enter execute() for the same proposal id and receive p.value a second time before the state update, doubling the payout from council funds. (source: GroveCouncil.sol lines 42-48)

INFERENCE: A failed target call leaves the proposal executable forever, so an attacker can repeatedly attempt the same value transfer, each failed attempt reverting only that transaction while the proposal stays open for future retries. (source: GroveCouncil.sol lines 42-48)

INFERENCE: Users who deposit ETH into the council via receive() lose control of it; any passed proposal can forward council ETH to arbitrary targets, and there is no user-level withdrawal function, so deposited ETH is only recoverable if a proposal explicitly sends it back. (source: GroveCouncil.sol lines 30, 37-40, 42-48)

INFERENCE: Weight moved via moveWeight() is not bounded by the sender's balance in a way that prevents the sender from going to zero while totalWeight stays fixed, so voting power can be shifted without changing the quorum denominator, letting a small quorum threshold be met by concentrated weight. (source: GroveCouncil.sol lines 33-35, 46)

UNKNOWN: Whether the constructor was called with members and weights arrays of mismatched lengths cannot be established from the source alone; if weights is shorter, the loop reads beyond the array and reverts, but if members is shorter, extra weights are ignored and totalWeight under-represents intended supply. (source: GroveCouncil.sol lines 17-21)

UNKNOWN: The actual ETH balance of the council at any time cannot be determined from source; it depends on deposits and prior executions not present in the code. (source: GroveCouncil.sol lines 30, 46)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This note covers only the economics angle: who can take ETH, when, and what a user loses when the logic is wrong. (source: step objective)

UNKNOWN: Vote integrity, execution re-entry details beyond value loss, quorum and supply mechanics, chair power, and proposal scope are covered by other specialists and are not assessed here. (source: step objective)
