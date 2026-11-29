# PollinationLease — economics specialist note

## findings

OBSERVATION: The constructor sets beekeeper = msg.sender, bondPerHive = _bondPerHive, and penaltyPerHive = _penaltyPerHive with no validation that either rate is non-zero or bounded. (source: PollinationLease.sol lines 32-35)

INFERENCE: If bondPerHive is zero, open accepts any msg.value because hives * 0 == 0, so a grower can open a lease with no bond and nothing is at stake; if penaltyPerHive is zero, settle pays the beekeeper nothing regardless of damage. (source: PollinationLease.sol lines 32-35 and 62-72)

UNKNOWN: Whether zero rates were intentionally allowed as a configuration choice or are an oversight cannot be established from the source alone. (source: PollinationLease.sol lines 32-35; no documentation or tests supplied)

OBSERVATION: open requires msg.value == hives * bondPerHive and stores l.bond = msg.value; the bond is held in the contract balance. (source: PollinationLease.sol lines 62-69)

INFERENCE: A user who opens a lease loses control of the full bond until settle or growerReclaim pays it out; if payout logic is wrong, the user's funds are locked or misdirected. (source: PollinationLease.sol lines 62-69, 72-81, 84-93)

OBSERVATION: settle computes penalty = damaged * penaltyPerHive and toGrower = l.bond - penalty with no check that damaged <= hives or that penalty <= l.bond. (source: PollinationLease.sol lines 72-81)

INFERENCE: If damaged > hives, the beekeeper can claim a penalty for more hives than were leased, overcharging the grower. (source: PollinationLease.sol lines 72-81)

INFERENCE: If penalty > l.bond, Solidity 0.8.24 checked arithmetic reverts on the underflow in l.bond - penalty, so settle fails entirely and no funds move; the grower cannot reclaim until 30 days after bloomEnds. (source: PollinationLease.sol lines 72-81; Solidity 0.8.24 checked arithmetic per pragma line 3)

OBSERVATION: settle sets l.settled = true before making either transfer. (source: PollinationLease.sol lines 78-80)

INFERENCE: If the first transfer (to the grower) reverts, the state update to settled is rolled back with the transaction, so double settlement is not achieved by a failed transfer; however, if both transfers succeed, settled prevents a second settle. (source: PollinationLease.sol lines 78-80)

UNKNOWN: Whether a failed transfer leaves the lease in a permanently unsettled but un-reclaimable state depends on whether growerReclaim's 30-day wait has elapsed; this timing interaction is not fully resolved by the source alone. (source: PollinationLease.sol lines 72-93)

OBSERVATION: growerReclaim requires msg.sender == l.grower, !l.settled, and block.timestamp > l.bloomEnds + 30 days, then sets l.settled = true and calls l.grower with the full bond. (source: PollinationLease.sol lines 84-93)

INFERENCE: If settle reverts (for example because penalty exceeds the bond), the grower is blocked from reclaiming for 30 days after bloomEnds even though no settlement occurred. (source: PollinationLease.sol lines 72-81 and 84-93)

OBSERVATION: settle uses .transfer to pay the grower and the beekeeper; growerReclaim uses .call{value: l.bid}("") — actually .call{value: l.bond}("") — to pay the grower. (source: PollinationLease.sol lines 79-80 and 90)

INFERENCE: .transfer forwards only 2300 gas and reverts on failure; if the grower is a contract without a payable fallback or with a reverting fallback, settle's grower transfer reverts and the entire settlement fails, locking the bond until the 30-day reclaim window. (source: PollinationLease.sol lines 79-80)

INFERENCE: If the beekeeper is a contract whose receive/fallback reverts, settle's second transfer reverts; because the grower transfer happens first, the grower is paid but the beekeeper is not, and the transaction reverts, rolling back both the state change and the grower's credit, so the grower is not actually paid either. (source: PollinationLease.sol lines 79-80)

INFERENCE: growerReclaim's low-level call forwards all gas and does not revert the whole transaction on failure because it checks the ok boolean and requires it; if the grower contract reverts, growerReclaim reverts and the bond remains locked with settled still false, allowing a later retry after the wait period. (source: PollinationLease.sol lines 89-92)

OBSERVATION: setRates is external, restricted to the beekeeper, and changes bondPerHive and penaltyPerHive immediately with no lease-specific snapshot. (source: PollinationLease.sol lines 38-41)

INFERENCE: Changing bondPerHive after a lease is open does not affect that lease's stored bond, but changing penaltyPerHive changes the penalty used at settle time for any not-yet-settled lease, so the beekeeper can raise the penalty after bloomEnds but before settle and extract more than the grower agreed to. (source: PollinationLease.sol lines 38-41, 72-81)

INFERENCE: Because open validates msg.value against the current bondPerHive, lowering bondPerHive after a lease is open does not let a grower top up or withdraw the difference; the bond is fixed at open time. (source: PollinationLease.sol lines 62-69)

OBSERVATION: bloomEnds is supplied by the grower at open time and stored as uint64; settle requires block.timestamp >= bloomEnds and growerReclaim requires block.timestamp > bloomEnds + 30 days. (source: PollinationLease.sol lines 62-69, 84-93)

INFERENCE: If bloomEnds is in the past, settle can be called immediately and growerReclaim becomes available 30 days after that past date (possibly immediately), shortening or eliminating the intended bloom window. (source: PollinationLease.sol lines 72-81 and 84-93)

INFERENCE: If bloomEnds is very far in the future, settle is blocked until that time and growerReclaim is blocked for 30 days after, locking the grower's bond for an extended period; the beekeeper also cannot settle until then. (source: PollinationLease.sol lines 72-81 and 84-93)

INFERENCE: bloomEnds + 30 days could overflow uint64 if bloomEnds is near type(uint64).max, causing growerReclaim's wait check to behave unexpectedly or revert; this depends on the chosen value. (source: PollinationLease.sol line 87)

UNKNOWN: The maximum intended bloom duration and acceptable bloomEnds range are not specified in the source, so whether a far-future bloomEnds is an attack or a legitimate long lease cannot be established. (source: PollinationLease.sol lines 62-69; no policy document supplied)

## limits

UNKNOWN: I could not check the deployed contract address, the actual ETH/token balance of the contract, or any off-chain agreements about rate-change notice periods. (source: only the Solidity source was supplied; no deployment or runtime data)

UNKNOWN: I could not verify whether .transfer to a contract grower or beekeeper actually reverts in practice, because no contract implementations for those roles were supplied. (source: PollinationLease.sol lines 79-80; no counterparty contracts supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)