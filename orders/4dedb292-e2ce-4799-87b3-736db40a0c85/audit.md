# audit.md

## Summary

I reviewed the HoodPool Solidity 0.8.24 source against four specialist notes (math, permissions, economics, reentrancy/call-ordering), merged the findings, and ranked them worst first. I identified 12 observations and 8 inferences across the lanes, anchored to specific lines, and noted 7 unknowns where the source alone could not establish exploitability or state outcomes.

## Findings (ranked worst first)

OBSERVATION: In HoodPool.sol line 12, `pool = address(this).balance - msg.value` uses checked subtraction; if forced ETH (e.g. selfdestruct) exceeds the post-deposit balance, the underflow reverts in Solidity 0.8.24. (source: HoodPool.sol line 12)

OBSERVATION: In HoodPool.sol line 13, `minted = (msg.value * totalShares) / pool` rounds to zero when the product is less than the pool, so a small deposit by a non-first depositor mints zero shares while increasing contract balance, diluting existing members. (source: HoodPool.sol line 13)

OBSERVATION: In HoodPool.sol line 13, the first-depositor branch mints `msg.value` shares when `totalShares == 0`, giving a 1:1 ETH-to-share ratio that permanently inflates the first depositor's share at the expense of later depositors. (source: HoodPool.sol line 13)

OBSERVATION: In HoodPool.sol line 19, `amount = (amountShares * address(this).balance) / totalShares` computes payout from the full contract balance including reserved ETH for approved but unpaid claims, so redeem can transfer funds reserved for pending claims. (source: HoodPool.sol line 19)

OBSERVATION: In HoodPool.sol line 19, `totalShares` is the divisor in redeem; if `totalShares` is zero the division reverts, making redeem unreachable after all shares are redeemed (though a subsequent deposit restores it). (source: HoodPool.sol line 19)

OBSERVATION: In HoodPool.sol line 30, `block.timestamp > lastClaimAt[msg.sender] + 30 days` starts the cooldown from the default zero, so the first claim is only blocked until block.timestamp exceeds ~2.59M seconds after epoch — already past on any live network, rendering the cooldown ineffective at launch. (source: HoodPool.sol lines 30-31)

OBSERVATION: In HoodPool.sol line 24, `claims.push(Claim(vet, msg.sender, amount, false, false))` accepts any amount including values greater than the pool balance or the member's share, so a claim can be filed for more ETH than the pool holds. (source: HoodPool.sol line 24)

OBSERVATION: In HoodPool.sol line 38, `reserved -= c.amount` underflows and reverts if `pay` is called twice on the same claim after `c.paid` is already true, because `reserved` was already decremented on the first successful payment. (source: HoodPool.sol line 38)

OBSERVATION: In HoodPool.sol line 19, redeem computes `amount` from `address(this).balance` while reserved claims are outstanding, so redeem pays out ETH that is reserved for approved claims, reducing the pool below what is needed to cover them. (source: HoodPool.sol line 19)

OBSERVATION: In HoodPool.sol line 45, `reserved -= c.amount` in `pay` underflows and reverts if `pay` is called twice on the same claim after `c.paid` is already true, because `reserved` was already decremented on the first successful payment. (source: HoodPool.sol line 45)

OBSERVATION: In HoodPool.sol line 38, `reserved += claims[id].amount` in `approve` increases `reserved` without checking that `claims[id].amount` plus existing `reserved` stays within `address(this).balance`, so approved claims can reserve more ETH than the pool actually contains. (source: HoodPool.sol line 38)

OBSERVATION: In HoodPool.sol line 19, redeem divides by `totalShares` at line 42; if `totalShares` is zero (e.g., after all shares redeemed) the division reverts with a division-by-zero error. (source: HoodPool.sol line 19)

INFERENCE: The combination of line 12 underflow on forced ETH and line 13 zero-share rounding means an attacker can force ETH into the contract to distort `pool`, then make small deposits that mint zero shares, diluting existing members without increasing their share count. (source: HoodPool.sol lines 12-13)

INFERENCE: The division-by-zero at line 19 when `totalShares == 0` means redeem cannot be called after all shares are redeemed, but any deposit (line 13) restores `totalShares > 0`, so the condition is transient rather than permanent. (source: HoodPool.sol lines 13, 19)

INFERENCE: Reserved underflow at line 45 only occurs if `pay` is executed twice on the same claim; since `c.paid` is set to true after the first payment (line 44) but the external call (line 43) happens before state updates, reentrancy could allow a second `pay` before `reserved` is decremented, though the `require(c.approved)` remains true and `c.paid` is not checked. (source: HoodPool.sol lines 43-45)

INFERENCE: Because pay is unrestricted and approved claims increment reserved at approve time, any party can force reserved to reflect claims that may never be payable, distorting the redeem share price for all members. (source: HoodPool.sol lines 70-76, 78-86, 41-49)

INFERENCE: The 30-day cooldown provides no protection at launch because `lastClaimAt[msg.sender]` is zero for every address and `block.timestamp > 30 days` is true immediately after deployment. (source: HoodPool.sol fileClaim(), lines 50-57)

INFERENCE: A large deposit immediately before `setSteward` can create a transient majority that seizes stewardship, after which the new steward can approve arbitrary claims. (source: HoodPool.sol setSteward(), lines 85-91)

INFERENCE: A reentrant vet with a fallback can receive payment for the same claim multiple times; each inner `pay()` call succeeds while `c.approved` remains true, and `reserved` only underflows on unwind after all transfers complete, rolling back the entire transaction. (source: HoodPool.sol pay(), lines 71-80)

INFERENCE: Redeem can be called while a claim is approved but unpaid, reducing `totalShares` and the pool balance while `reserved` still covers the claim, leaving insufficient ETH to pay the claim when `pay()` is later called. (source: HoodPool.sol redeem(), lines 41-48; approve(), lines 65-69)

UNKNOWN: Whether forced ETH via `selfdestruct` is practically available on the deployment network cannot be established from the source alone; it depends on the existence of a selfdestructing contract at deployment time. (source: HoodPool.sol lines 12-13; no external contract code supplied)

UNKNOWN: The exact amount of dust left in the contract after repeated truncated redemptions (line 19) cannot be quantified without knowing deposit and redemption amounts and the sequence of balance changes. (source: HoodPool.sol line 19; no transaction trace supplied)

UNKNOWN: Whether a claim amount above the pool (line 24) can be approved and then cause a revert at payment (line 43) depends on the steward's approval decisions and subsequent deposits, which are not determined by the source. (source: HoodPool.sol lines 24, 38, 43)

UNKNOWN: Whether a reentrant `pay()` call can actually complete multiple transfers before the outer transaction reverts on the reserved underflow cannot be established from static source alone; the checked-arithmetic underflow on unwind rolls back all transfers, so no net drain is proven. (source: HoodPool.sol pay(), lines 71-80; Solidity 0.8.24 checked arithmetic)

UNKNOWN: Whether a transient majority in `setSteward` can be achieved in a single transaction or requires front-running across blocks cannot be established from static source alone. (source: HoodPool.sol setSteward(), lines 85-91)

UNKNOWN: The effect of the `require(ok, "send failed")` at line 43 when `c.vet` is a contract that reverts on receive could not be fully evaluated because no vet contract code was supplied. (source: HoodPool.sol line 43; no vet contract implementation)

UNKNOWN: The interaction between `reserved` and `address(this).balance` when forced ETH arrives between `approve` (line 38) and `pay` (line 43) could not be traced because no forced-ETH mechanism or timing was supplied. (source: HoodPool.sol lines 38, 43; no external ETH-forcing code)

UNKNOWN: The exact final balance state after interleaved redeem, approve, and pay calls cannot be determined without execution traces. (source: HoodPool.sol redeem(), lines 41-48; approve(), lines 65-69; pay(), lines 71-80)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
