# findings-math.md

# Math findings

## findings

OBSERVATION: In `stake()` at RelayStake.sol line 20, `ops[msg.sender].stake += msg.value` accumulates ETH with no upper bound and no check against `MIN_STAKE`, so a stake can grow past any intended cap and a new operator can be created below `MIN_STAKE` and remain active per `isActive`. (source: RelayStake.sol lines 17, 20)

OBSERVATION: In `requestUnbond()` at RelayStake.sol line 27, `o.unbondAmount = amount` overwrites any previously pending unbond amount without adding to it or validating that `o.unbondAmount` is already zero, so a pending request can be replaced and its clock restarted. (source: RelayStake.sol lines 25-28)

OBSERVATION: In `requestUnbond()` at RelayStake.sol line 27, `o.unbondAt = block.timestamp + DELAY` under Solidity 0.8.24 checked arithmetic reverts if `block.timestamp` is near `type(uint256).max`, so a late-blockchain timestamp can make the function revert instead of recording a request. (source: RelayStake.sol line 27; pragma line 2)

OBSERVATION: In `withdraw()` at RelayStake.sol line 34, `o.stake -= a` under Solidity 0.8.24 checked arithmetic reverts if `o.stake < o.unbondAmount`, which can occur after a `challenge` or `wardenSlash` reduced `stake` below the recorded unbond amount, causing a previously valid withdrawal to fail. (source: RelayStake.sol lines 33-34; lines 43-44; lines 50-51)

OBSERVATION: In `challenge()` at RelayStake.sol line 44, `uint256 cut = ops[op].stake / 2` uses integer division that truncates toward zero, so an operator with stake 1 wei yields `cut = 0` and transfers 0 ETH while still marking the proof as used. (source: RelayStake.sol lines 42-44)

OBSERVATION: In `challenge()` at RelayStake.sol line 44, `ops[op].stake -= cut` under Solidity 0.8.24 checked arithmetic cannot underflow because `cut` is derived from `ops[op].stake / 2`, which is always less than or equal to the stake. (source: RelayStake.sol line 44; pragma line 2)

OBSERVATION: In `wardenSlash()` at RelayStake.sol line 51, `ops[op].stake -= amount` under Solidity 0.8.24 checked arithmetic reverts if `amount > ops[op].stake`, so the warden cannot drive a stake below zero; the revert rolls back the entire call including any state changes. (source: RelayStake.sol line 51; pragma line 2)

OBSERVATION: In `withdraw()` at RelayStake.sol line 36, `o.stake -= a` executes before `payable(msg.sender).transfer(a)` at line 37, so the balance is decremented prior to the external call; if the transfer reverts (e.g., to a contract without a payable fallback), the state change rolls back and no ETH is moved. (source: RelayStake.sol lines 34-37)

OBSERVATION: In `challenge()` at RelayStake.sol line 45, `payable(msg.sender).transfer(cut)` executes after `ops[op].stake -= cut` at line 44, so the stake is reduced before the ETH is sent; a failed transfer reverts the stake reduction as well. (source: RelayStake.sol lines 44-45)

OBSERVATION: In `wardenSlash()` at RelayStake.sol line 52, `payable(warden).transfer(amount)` executes after `ops[op].stake -= amount` at line 51, so the stake is reduced before the ETH is sent; a failed transfer reverts the slash as well. (source: RelayStake.sol lines 51-52)

OBSERVATION: In `withdraw()` at RelayStake.sol line 33, `require(block.timestamp >= o.unbondAt, "early")` permits withdrawal exactly at `unbondAt`; if `unbondAt` is 0 (default for an operator that never requested unbonding), any caller can withdraw the operator's entire recorded `unbondAmount` of 0, transferring 0 ETH and changing no balance. (source: RelayStake.sol lines 33-37)

OBSERVATION: In `isActive()` at RelayStake.sol line 39, `ops[op].stake >= MIN_STAKE` compares the full stored stake against `MIN_STAKE` even while an unbond is pending and `unbondAmount` has not yet been deducted, so an operator mid-unbond can still appear active. (source: RelayStake.sol lines 38-39; line 17)

OBSERVATION: In `withdraw()` at RelayStake.sol line 35, `o.unbondAmount = 0` zeroes the unbond amount before the transfer at line 37; because Solidity 0.8.24 reverts propagate and undo all state changes, a failed transfer restores `unbondAmount`, so no partial or duplicate withdrawal can persist. (source: RelayStake.sol lines 35-37; pragma line 2)

OBSERVATION: In `stake()` at RelayStake.sol line 20, repeated calls by the same operator accumulate `msg.value` into `stake` with no overflow guard; under Solidity 0.8.24 checked arithmetic the addition reverts at `type(uint256).max` rather than wrapping, so the stake cannot silently overflow. (source: RelayStake.sol line 20; pragma line 2)

OBSERVATION: In `challenge()` at RelayStake.sol line 43, `require(proof.length > 0, "proof")` only checks calldata length and never verifies cryptographic content, so any non-empty bytes are accepted as a valid proof; this is an authorization gap, not an arithmetic defect. (source: RelayStake.sol line 43)

OBSERVATION: In `challenge()` at RelayStake.sol line 42, `require(!used[msgHash], "used")` marks a `bytes32` hash as consumed; because `msgHash` is caller-supplied and never validated against operator identity or relay behavior, an operator can supply its own fresh hash from a second address to trigger a self-challenge. (source: RelayStake.sol lines 42-45)

INFERENCE: The combination of `requestUnbond` overwriting `unbondAmount` (line 27) and `withdraw` deducting `unbondAmount` from `stake` (line 34) means a slashed or challenged operator whose `stake` was reduced below its recorded `unbondAmount` will have `withdraw` revert at line 34, locking the withdrawal until more stake is added. (source: RelayStake.sol lines 27, 34, 44, 51)

INFERENCE: Because `challenge` halves stake with integer division (line 44) and `wardenSlash` subtracts an arbitrary amount (line 51), both can reduce `stake` below `MIN_STAKE` without any subsequent enforcement, so `isActive` may return false for an operator that still holds a recorded unbond request. (source: RelayStake.sol lines 39, 44, 51; line 17)

INFERENCE: No division-by-zero condition exists in the contract: the only division is `stake / 2` at line 44, and division by the constant 2 cannot be zero. (source: RelayStake.sol line 44; pragma line 2)

INFERENCE: ETH travels from `msg.value` into `ops[msg.sender].stake` at line 20, is reduced by `challenge` at line 44 and `wardenSlash` at line 51, and is paid out by `withdraw` at line 37 and `challenge` at line 45 via `.transfer`, all under checked 0.8.24 arithmetic that reverts on underflow or overflow rather than wrapping. (source: RelayStake.sol lines 20, 34, 37, 44, 45, 51, 52)

UNKNOWN: Whether the sum of all `ops[op].stake` values stays equal to the contract's actual ETH balance after challenges and slashes cannot be established from the source alone, because no function reads `address(this).balance` and no invariant is stated. (source: RelayStake.sol full contract; no balance-tracking function present)

UNKNOWN: Whether `MIN_STAKE` is enforced after partial unbonding or slashing cannot be established as enforced, because no function reverts when `stake` falls below `MIN_STAKE`; `isActive` only reads the value. (source: RelayStake.sol lines 17, 38-39; no enforcement call found)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This angle covers only arithmetic, rounding, precision, division by zero, and the flow of a number from input to balance; it does not cover access control, event emission, reentrancy, or the warden's immutability. (source: step objective and angle definition)

UNKNOWN: The exact ETH balance of the contract at any point cannot be determined from the source, because no function exposes `address(this).balance` and no transaction traces were supplied. (source: RelayStake.sol full contract; no balance query)
