# findings-math.md

# HoodPool Arithmetic Findings

## findings

OBSERVATION: In HoodPool.sol line 12, `pool = address(this).balance - msg.value` computes the pre-deposit balance by subtracting the incoming value from the post-deposit balance; if `msg.value` exceeds `address(this).balance` (possible only via forced ETH such as `selfdestruct`), this underflows and reverts in Solidity 0.8.24 checked arithmetic. (source: HoodPool.sol line 12)

OBSERVATION: In HoodPool.sol line 13, `minted = (msg.value * totalShares) / pool` uses integer division that truncates toward zero; when `msg.value * totalShares < pool`, `minted` is zero, so a small deposit by a non-first depositor can mint zero shares while still increasing `address(this).balance`. (source: HoodPool.sol line 13)

OBSERVATION: In HoodPool.sol line 13, the first-depositor branch `totalShares == 0 ? msg.value : ...` mints `msg.value` shares for 1 wei, giving the first depositor a 1:1 ETH-to-share ratio while later depositors receive `floor(msg.value * totalShares / pool)` shares, which is a dilutive inflation trick. (source: HoodPool.sol line 13)

OBSERVATION: In HoodPool.sol line 19, `amount = (amountShares * address(this).balance) / totalShares` uses integer division that truncates toward zero, so redeeming small share amounts can pay out less than the pro-rata value and leave dust in the contract. (source: HoodPool.sol line 19)

OBSERVATION: In HoodPool.sol line 19, `totalShares` is the divisor in the redeem payout calculation; if `totalShares` is 0, the division reverts with a division-by-zero error, so redeem is unreachable when no shares exist. (source: HoodPool.sol line 19)

OBSERVATION: In HoodPool.sol line 19, `address(this).balance` in the redeem numerator includes ETH that was forced into the contract by external means (e.g. `selfdestruct`) and is not represented by any shares, inflating the per-share payout for redeemers. (source: HoodPool.sol line 19)

OBSERVATION: In HoodPool.sol line 30, `block.timestamp > lastClaimAt[msg.sender] + 30 days` starts the cooldown from `lastClaimAt[msg.sender] = 0` (default), so the first claim is only blocked until block.timestamp exceeds 30 days (approximately 2592000 seconds after the Unix epoch), which is already in the past on any live network. (source: HoodPool.sol lines 30-31)

OBSERVATION: In HoodPool.sol line 30, `30 days` is a Solidity time unit equal to 30 * 24 * 60 * 60 = 2592000 seconds; no overflow occurs in the addition `lastClaimAt[msg.sender] + 30 days` for realistic timestamps within uint256 range. (source: HoodPool.sol line 30)

OBSERVATION: In HoodPool.sol line 24, `claims.push(Claim(vet, msg.sender, amount, false, false))` accepts any `amount` including values greater than `address(this).balance` or greater than the member's share of the pool, so a claim can be filed for more ETH than the pool holds. (source: HoodPool.sol line 24)

OBSERVATION: In HoodPool.sol line 38, `reserved += claims[id].amount` in `approve` increases `reserved` without checking that `claims[id].amount` plus existing `reserved` stays within `address(this).balance` or total shares value, so approved claims can reserve more than the pool can pay. (source: HoodPool.sol line 38)

OBSERVATION: In HoodPool.sol line 45, `reserved -= c.amount` in `pay` underflows and reverts if `pay` is called twice on the same claim after `c.paid` is already true, because `reserved` was already decremented on the first successful payment. (source: HoodPool.sol line 45)

OBSERVATION: In HoodPool.sol line 19, redeem computes `amount` from `address(this).balance` while `reserved` claims are outstanding and unpaid, so redeem pays out ETH that is reserved for approved claims, reducing the pool below what is needed to cover them. (source: HoodPool.sol line 19)

INFERENCE: The combination of line 12 underflow on forced ETH and line 13 zero-share rounding means an attacker can force ETH into the contract to distort `pool`, then make small deposits that mint zero shares, diluting existing members without increasing their share count. (source: HoodPool.sol lines 12-13)

INFERENCE: The division-by-zero at line 19 when `totalShares == 0` means redeem cannot be called after all shares are redeemed, but any deposit (line 13) restores `totalShares > 0`, so the condition is transient rather than permanent. (source: HoodPool.sol lines 13, 19)

INFERENCE: Reserved underflow at line 45 only occurs if `pay` is executed twice on the same claim; since `c.paid` is set to true after the first payment (line 44) but the external call (line 43) happens before state updates, reentrancy could allow a second `pay` before `reserved` is decremented, though the `require(c.approved)` remains true and `c.paid` is not checked. (source: HoodPool.sol lines 43-45)

UNKNOWN: Whether forced ETH via `selfdestruct` is practically available on the deployment network cannot be established from the source alone; it depends on the existence of a selfdestructing contract at deployment time. (source: HoodPool.sol lines 12-13; no external contract code supplied)

UNKNOWN: The exact amount of dust left in the contract after repeated truncated redemptions (line 19) cannot be quantified without knowing deposit and redemption amounts and the sequence of balance changes. (source: HoodPool.sol line 19; no transaction trace supplied)

UNKNOWN: Whether a claim amount above the pool (line 24) can be approved and then cause a revert at payment (line 43) depends on the steward's approval decisions and subsequent deposits, which are not determined by the source. (source: HoodPool.sol lines 24, 38, 43)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: The compiler's overflow behavior for `lastClaimAt[msg.sender] + 30 days` at extreme timestamp values near uint256 max could not be checked because no timestamp values near the boundary were supplied. (source: HoodPool.sol line 30; no boundary timestamp inputs)

UNKNOWN: The interaction between `reserved` and `address(this).balance` when forced ETH arrives between `approve` (line 38) and `pay` (line 43) could not be traced because no forced-ETH mechanism or timing was supplied. (source: HoodPool.sol lines 38, 43; no external ETH-forcing code)

UNKNOWN: The effect of the `require(ok, "send failed")` at line 43 when `c.vet` is a contract that reverts on receive could not be fully evaluated because no vet contract code was supplied. (source: HoodPool.sol line 43; no vet contract implementation)
