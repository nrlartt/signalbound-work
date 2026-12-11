# findings-permissions.md

## findings

OBSERVATION: HorseShares.sol line 14 declares `address public curator;` and line 23 sets `curator = msg.sender;` in the constructor, so the deploying address is the sole curator and no other role is defined. (source: HorseShares.sol lines 14, 23)

OBSERVATION: HorseShares.sol line 62 in `cancelOffer()` requires `msg.sender == bidder || msg.sender == curator`, so the curator may cancel any offer regardless of who placed it. (source: HorseShares.sol line 62)

OBSERVATION: HorseShares.sol line 63 executes `payable(bidder).transfer(offer);` before line 64 zeroes `offer` and line 65 clears `bidder`, so a curator cancellation refunds the current bidder using the pre-cancellation offer value. (source: HorseShares.sol lines 63-65)

OBSERVATION: HorseShares.sol line 42 in `accept()` has no `onlyCurator`, `onlyBidder`, or role check; any address may call it if `block.timestamp < offerEnds` and `!accepted[msg.sender]`. (source: HorseShares.sol line 42)

OBSERVATION: HorseShares.sol line 32 in `makeOffer()` has no access control beyond `msg.value > offer` and `!soldOut`; any address may place an ETH buyout offer. (source: HorseShares.sol line 32)

OBSERVATION: HorseShares.sol line 27 in `transfer()` has no access control; any address may move shares from `msg.sender` to any `to`. (source: HorseShares.sol line 27)

OBSERVATION: HorseShares.sol line 49 in `finalize()` has no access control; any address may call it once `acceptedShares * 10000 >= TOTAL_SHARES * ACCEPT_BPS`. (source: HorseShares.sol line 49)

OBSERVATION: HorseShares.sol line 55 in `redeem()` has no access control; any address may call it once `soldOut` is true, receiving `offer * shares[msg.sender] / TOTAL_SHARES`. (source: HorseShares.sol line 55)

INFERENCE: The curator can cancel any offer at any time before `soldOut`, refunding the bidder and clearing the offer, which lets the curator block a sale even after holders have accepted; accepted state is not reset by `cancelOffer`, so prior acceptances may carry over to a later offer. (source: HorseShares.sol lines 62-65, 42-45)

INFERENCE: Because `accept()` is open to any address and `accepted` is never reset when a new offer arrives, a holder who accepted a prior lower offer cannot re-accept under a new higher offer, and `acceptedShares` may include votes for an offer that is no longer live. (source: HorseShares.sol lines 42-45, 32-39)

INFERENCE: Because `finalize()` is open to any address and measures `acceptedShares` against the constant `TOTAL_SHARES` rather than the real issued supply, anyone can trigger `soldOut = true` once the threshold is met, after which any address holding shares may redeem. (source: HorseShares.sol lines 49-51, 55-60)

INFERENCE: Holders can lose their money if `redeem()` sends ETH before zeroing shares (line 57 before line 58), allowing reentrant calls that draw multiple slices from the contract balance, or if `cancelOffer()` is called by the curator after acceptances but before finalize, leaving holders with accepted votes on a cancelled offer and no mechanism to un-accept. (source: HorseShares.sol lines 55-60, 62-65)

INFERENCE: Paths that skip authorization entirely: `makeOffer`, `accept`, `transfer`, `finalize`, and `redeem` all lack role restrictions and are gated only by state preconditions; only `cancelOffer` restricts callers to bidder or curator. (source: HorseShares.sol lines 27, 32, 42, 49, 55 vs line 62)

## limits

UNKNOWN: Whether the constructor is ever called with mismatched `holders` and `amounts` array lengths, or with amounts that do not sum to `TOTAL_SHARES`, because no deployment call or constructor invocation is visible in the source. (source: HorseShares.sol lines 23-26; no deployment trace supplied)

UNKNOWN: Whether the curator address is a multisig, a timelock, or an externally owned account, because the source only records `curator = msg.sender` at deployment with no further role management. (source: HorseShares.sol line 23)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)