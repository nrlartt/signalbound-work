# findings-economics.md

## findings

OBSERVATION: Deposit pricing computes pool as address(this).balance - msg.value before the deposit is credited, so the first deposit mints msg.value shares while totalShares remains zero, giving the first depositor one share per wei and a permanent pricing advantage over later depositors (source: HoodPool.sol deposit(), lines 31-34)
INFERENCE: Later depositors receive fewer shares per wei than the first depositor because the denominator pool excludes their own msg.value while totalShares is already non-zero (source: HoodPool.sol deposit(), lines 31-34)
OBSERVATION: Redeem computes amount as (amountShares * address(this).balance) / totalShares using the full contract balance, including ETH reserved for approved but unpaid claims, so a redeem can pull funds that are reserved for a pending claim (source: HoodPool.sol redeem(), lines 41-48)
INFERENCE: A member can redeem while a claim is approved but unpaid, reducing totalShares and the pool balance while reserved still covers the claim, leaving insufficient ETH to pay the claim when pay() is later called (source: HoodPool.sol redeem(), lines 41-48; approve(), lines 65-69)
OBSERVATION: fileClaim requires only shares[msg.sender] > 0 and block.timestamp > lastClaimAt[msg.sender] + 30 days; since lastClaimAt defaults to zero, any address with shares can file immediately after deployment with no waiting period (source: HoodPool.sol fileClaim(), lines 50-57)
INFERENCE: The 30-day cooldown provides no protection at launch because lastClaimAt[msg.sender] is zero for every address and block.timestamp > 30 days is true immediately after deployment (source: HoodPool.sol fileClaim(), lines 50-57)
OBSERVATION: pay sends c.amount to c.vet via c.vet.call{value: c.amount} before setting c.paid = true and before reducing reserved, so a reentrant call to pay from the vet's fallback can execute while c.approved is still true and c.paid is still false (source: HoodPool.sol pay(), lines 71-80)
INFERENCE: A vet with a reentrant fallback can receive payment for the same claim multiple times; each inner pay() call succeeds while c.approved remains true, and reserved only underflows on unwind after all transfers complete, rolling back the entire transaction (source: HoodPool.sol pay(), lines 71-80)
OBSERVATION: setSteward permits msg.sender == steward or shares[msg.sender] > totalShares / 2, so a member who briefly accumulates more than half the shares can call setSteward and appoint themselves or an ally (source: HoodPool.sol setSteward(), lines 85-91)
INFERENCE: A large deposit immediately before setSteward can create a transient majority that seizes stewardship, after which the new steward can approve arbitrary claims (source: HoodPool.sol setSteward(), lines 85-91)
OBSERVATION: redeem divides by totalShares at line 42; if totalShares is zero (e.g., after all shares are redeemed), the division reverts with a division-by-zero error (source: HoodPool.sol redeem(), line 42)
OBSERVATION: approve adds claims[id].amount to reserved without checking that reserved + claims[id].amount <= address(this).balance, so reserved can exceed the actual ETH balance (source: HoodPool.sol approve(), lines 65-69)
INFERENCE: If reserved exceeds address(this).balance, pay() can transfer c.amount and then reserved -= c.amount may still succeed arithmetically, but subsequent pays or redeems may fail for lack of funds, and reserved no longer tracks real claim obligations (source: HoodPool.sol approve(), lines 65-69; pay(), lines 71-80)
OBSERVATION: pay does not check c.paid before executing, so an already-paid claim with c.approved still true can be paid again if reentrancy or another path re-enters pay (source: HoodPool.sol pay(), lines 71-80)
INFERENCE: Repeated payment of the same claim depletes reserved and the pool balance beyond the intended claim amount (source: HoodPool.sol pay(), lines 71-80)
OBSERVATION: approve does not verify that claims[id].amount <= address(this).balance, so a claim can be approved for more ETH than the pool holds (source: HoodPool.sol approve(), lines 65-69)
INFERENCE: An approved claim larger than the pool balance can never be paid in full, reserving funds that are unavailable and reducing what redeeming members can receive (source: HoodPool.sol approve(), lines 65-69; redeem(), lines 41-48)

## limits

UNKNOWN: Whether a reentrant pay() call can actually complete multiple transfers before the outer transaction reverts on the reserved underflow cannot be established from static source alone; the checked-arithmetic underflow on unwind rolls back all transfers, so no net drain is proven (source: HoodPool.sol pay(), lines 71-80; Solidity 0.8.24 checked arithmetic)
UNKNOWN: Whether a transient majority in setSteward can be achieved in a single transaction or requires front-running across blocks cannot be established from static source alone (source: HoodPool.sol setSteward(), lines 85-91)
UNKNOWN: The exact final balance state after interleaved redeem, approve, and pay calls cannot be determined without execution traces (source: HoodPool.sol redeem(), lines 41-48; approve(), lines 65-69; pay(), lines 71-80)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
