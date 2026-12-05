# findings-permissions.md

# findings-permissions.md

## summary

I read the HoodPool listing line by line and extracted every access control, every role, and every path that skips one: the constructor-set steward, the steward-only approve gate, the member-gated fileClaim, the majority-or-steward setSteward gate, and the unrestricted public pay and redeem functions. This step did not produce the merged audit.md or the other three specialist notes.

## findings

OBSERVATION: The constructor sets steward = msg.sender with no input validation, so the deploying address becomes the sole steward and there is no on-chain mechanism to recover if that address is lost. (source: HoodPool.sol, constructor, lines 33-35)

OBSERVATION: approve(uint256 id) is restricted to msg.sender == steward by require at line 70, so only the steward may mark a claim approved and increment reserved. (source: HoodPool.sol, lines 70-76)

OBSERVATION: approve does not verify that claims[id] exists, that it is unpaid, or that the claim's vet differs from the steward, so the steward may approve a never-filed or already-paid claim and may approve a claim naming themselves as vet. (source: HoodPool.sol, lines 70-76)

OBSERVATION: fileClaim(address payable vet, uint256 amount) requires shares[msg.sender] > 0 at line 52, so only a member holding shares may file a claim. (source: HoodPool.sol, line 52)

OBSERVATION: fileClaim does not require amount > 0, does not cap amount against the pool balance, and does not verify that vet != msg.sender, so a member may file a zero-amount, over-pool, or self-referential claim. (source: HoodPool.sol, lines 52-60)

OBSERVATION: pay(uint256 id) at line 78 is public with no role restriction, so anyone may trigger payment of an approved claim. (source: HoodPool.sol, line 78)

OBSERVATION: pay does not check c.paid before sending, so an already-paid claim may be paid again if reentrancy or a double-call path exists. (source: HoodPool.sol, lines 78-86)

OBSERVATION: setSteward(address newSteward) at line 89 permits msg.sender == steward or shares[msg.sender] > totalShares / 2, so a member who briefly holds a majority of shares may appoint themselves steward. (source: HoodPool.sol, lines 89-92)

OBSERVATION: setSteward does not validate newSteward != address(0) or newSteward != msg.sender, so the stewardship may be transferred to the zero address or left unchanged. (source: HoodPool.sol, lines 89-92)

OBSERVATION: redeem(uint256 amountShares) at line 41 is public with no role restriction beyond share ownership, so any member may redeem their own shares; there is no admin pause or emergency exit. (source: HoodPool.sol, line 41)

OBSERVATION: deposit() at line 37 is public and payable with no role restriction, so anyone may deposit ETH and receive shares; there is no allowlist or cap. (source: HoodPool.sol, line 37)

OBSERVATION: There is no function to renounce membership, freeze shares, or blacklist a member, so once shares are held the member retains fileClaim and redeem access indefinitely. (source: HoodPool.sol, full contract, lines 1-94)

INFERENCE: The steward role is the single point of administrative authority: approve and setSteward both trace to it, and a majority shareholder can seize it via setSteward, concentrating control in whichever party holds >50% of totalShares. (source: HoodPool.sol, lines 33-35, 70, 89-92)

INFERENCE: Because pay is unrestricted and approved claims increment reserved at approve time, any party can force reserved to reflect claims that may never be payable, distorting the redeem share price for all members. (source: HoodPool.sol, lines 70-76, 78-86, 41-49)

UNKNOWN: Whether the deployed constructor caller (initial steward) is a multi-sig, EOA, or contract cannot be determined from the source listing alone. (source: HoodPool.sol, constructor, lines 33-35; no deployment context supplied)

UNKNOWN: Whether an off-chain governance process exists to rotate or recover the steward cannot be determined from the source listing alone. (source: HoodPool.sol, full contract, lines 1-94; no off-chain documentation supplied)

UNKNOWN: Whether a majority shareholder coalition is practically achievable given the deposit pricing formula cannot be determined without off-chain share distribution data. (source: HoodPool.sol, lines 37-40; no shareholder registry supplied)

## limits

This note covers only access control, roles, and paths that skip authorization. It does not cover share pricing, reentrancy, windows and arithmetic, or funds accounting except where those intersect with who may call a function. It does not include compiled execution, deployed bytecode, or off-chain governance evidence.
