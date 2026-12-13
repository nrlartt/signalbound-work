# Permissions findings: RelayStake

Angle: access control, roles, and paths that skip a check. Line numbers count the supplied listing, where the SPDX line is line 1 and the file has 60 lines.

## findings

Ranked worst first. Severity labels are my judgement from reading the source. No reviewed runtime proof matches this source, so no impact below is proven.

### 1. challenge() has no caller or target authorization and no real proof check (lines 46-53), severity High

OBSERVATION: challenge is external and has no modifier and no comparison of msg.sender against any role, operator or registry. (source: RelayStake.sol lines 46-53)

OBSERVATION: The only gates are !used[msgHash] at line 47 and proof.length > 0 at line 49. msgHash is chosen by the caller and is not tied to op, and proof is never read beyond its length. (source: RelayStake.sol lines 47-49)

OBSERVATION: Lines 50-52 compute cut = ops[op].stake / 2, subtract it from ops[op].stake and transfer cut to msg.sender. (source: RelayStake.sol lines 50-52)

OBSERVATION: There is no check that op is a registered operator, that msg.sender differs from op, or that any relay was actually bad. (source: RelayStake.sol lines 46-53)

INFERENCE: By reading the source, any address can act as challenger against any operator and receive half of that operator's stake. The only requirements are an unused hash and a non-empty byte string. (source: RelayStake.sol lines 46-52)

INFERENCE: Source trace, not executed. Take operator A with ops[A].stake = 10 ether and unused hash h. Address B calls challenge(A, h, 0x01). used[h] becomes true. cut = 5 ether, ops[A].stake goes from 10 to 5 ether, and 5 ether is sent to B. A second call with a fresh hash h2 halves A to 2.5 ether. (source: RelayStake.sol lines 47-52)

INFERENCE: Nothing in the source separates a challenger from the operator. If A controls B, B can call challenge(A, h, 0x01) and receive half of A's stake with no requestUnbond and no 7-day wait. The unbond gate at line 35 is not on this path. (source: RelayStake.sol lines 35, 46-52)

INFERENCE: Whether the transfer at line 52 succeeds depends on the contract's ETH balance and the recipient. Both are outside this angle, so the end-to-end payout is not established. (source: RelayStake.sol line 52)

INFERENCE: Fix. Make challenge verify real evidence or restrict it to a designated adjudicator role. Bind msgHash to op. Reject msg.sender == op. Pay challenger rewards through a delay or a bond. (source: RelayStake.sol lines 46-53)

### 2. wardenSlash() is the only role-gated path, and the role is a single key that cannot change (lines 14, 18-20, 55-59), severity High

OBSERVATION: wardenSlash requires msg.sender == warden at line 56. It is the only function in the contract with a caller check. (source: RelayStake.sol lines 22, 26, 33, 42, 46, 55-56)

OBSERVATION: warden is written once, at line 19 in the constructor, as msg.sender. No other line assigns to warden, so there is no setter, no transfer of the role and no renounce. (source: RelayStake.sol lines 14, 19)

OBSERVATION: wardenSlash takes any op and any amount. It has no cause, no proof and no cap other than the checked subtraction at line 57. It then sends amount to payable(warden) at line 58. (source: RelayStake.sol lines 55-59)

INFERENCE: Under Solidity 0.8.24 checked arithmetic, an amount above ops[op].stake makes line 57 revert. The warden can therefore take up to the entire stake of any operator, but not more. (source: RelayStake.sol line 57 and pragma at line 2)

INFERENCE: Whoever holds the deployer key has unreviewable authority over every operator's stake and receives the proceeds. If the key is lost or compromised, the role cannot be rotated. (source: RelayStake.sol lines 14, 19, 55-59)

INFERENCE: wardenSlash pays out without any unbond delay, as challenge does. Both bypass the DELAY check at line 35. (source: RelayStake.sol lines 35, 55-59)

INFERENCE: Fix. Add a two-step warden transfer, a multisig or timelock, a per-slash cap with a cause or evidence reference, and route proceeds to a treasury instead of the warden. (source: RelayStake.sol lines 14, 55-59)

### 3. Two paths reduce a stake without the unbonding gate (lines 33-40 versus 46-53 and 55-59), severity Medium

OBSERVATION: The delay check require(block.timestamp >= o.unbondAt) exists only in withdraw at line 35. (source: RelayStake.sol line 35)

OBSERVATION: challenge (lines 51-52) and wardenSlash (lines 57-58) reduce ops[op].stake and pay out immediately. Neither reads unbondAt. (source: RelayStake.sol lines 51-52, 57-58)

INFERENCE: The 7-day delay restricts only an operator's own withdrawal. It does not restrict the two other exit paths. This matters for permissions because those paths are open to any caller (finding 1) or to the single warden (finding 2). (source: RelayStake.sol lines 35, 46-59)

### 4. Self-service functions are scoped to msg.sender: this corrects the earlier note, no authorization defect found (lines 22-24, 26-31, 33-40), severity Informational

OBSERVATION: stake() adds msg.value to ops[msg.sender].stake at line 23. A caller can only fund their own record. (source: RelayStake.sol lines 22-24)

OBSERVATION: requestUnbond and withdraw both load ops[msg.sender] at lines 27 and 34. A caller can only touch their own record. withdraw pays msg.sender at line 39. (source: RelayStake.sol lines 27, 34, 39)

INFERENCE: The earlier claim that anyone can deposit into another operator's stake, restart another operator's unbond clock, or withdraw another operator's funds is not supported by the source. Open deposit and withdrawal of one's own balance is not a missing authorization. (source: RelayStake.sol lines 22-40)

OBSERVATION: isActive at lines 42-44 is a public view with no state write. ops and used are public mappings, which give read-only getters. (source: RelayStake.sol lines 15-16, 42-44)

INFERENCE: The only paths where one account changes another account's record are challenge (line 51) and wardenSlash (line 57). The permissions risk is concentrated in those two functions. (source: RelayStake.sol lines 22-59)

## limits

UNKNOWN: Whether the contract's ETH balance covers the transfers at lines 52 and 58 after prior challenges and slashes. This belongs to the accounting angle and I did not trace it. (source: RelayStake.sol lines 52, 58; no balance-tracking code is read from this angle)

UNKNOWN: How withdraw behaves when a slash or challenge has reduced stake below a pending unbondAmount. That is an unbonding and arithmetic question outside this angle. (source: RelayStake.sol lines 29, 36-38, 51, 57)

UNKNOWN: Whether the warden is meant to be an EOA, a multisig or a contract, and whether deployment will transfer it. Only the constructor line is in the source. (source: RelayStake.sol lines 18-20; deployment context is not in the supplied brief)

UNKNOWN: Reentrancy, transfer gas limits for contract recipients, and the absence of events are not read from this angle. (source: RelayStake.sol lines 39, 52, 58; outside the permissions angle)

OBSERVATION: No reviewed runtime proof record matches the supplied source, so no AUDIT_EVIDENCE record is copied here. (source: supplied brief, semantic evidence policy)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
