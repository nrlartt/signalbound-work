# findings-permissions.md

## findings

OBSERVATION: `updateFeeVault(address nextVault)` has no `require` or modifier restricting `msg.sender` before assigning `feeVault = nextVault`. (source: supplied source, lines 20-22)
INFERENCE: Any caller can redirect future fee settlement to an address of their choosing. (source: supplied source, lines 20-22)
OBSERVATION: `sweepCavernFunds(address payable dest, uint256 amt)` restricts execution to `msg.sender == chair`, but does not check `settled`, `auctionEnd`, or whether `amt` is backed by contract balance. (source: supplied source, lines 40-44)
INFERENCE: The chair role can move funds while an auction may still be active, including funds associated with the current top bid. (source: supplied source, lines 40-44)
OBSERVATION: `finalizeAuction()` has no caller restriction and only checks `block.timestamp >= auctionEnd && !settled`. (source: supplied source, lines 46-52)
INFERENCE: Any account can trigger settlement once the auction end time has passed. (source: supplied source, lines 46-52)
OBSERVATION: The constructor sets `chair = msg.sender` and there is no function to transfer or renounce the chair role. (source: supplied source, lines 13-17)
INFERENCE: Chair authority is fixed to the deployer for the lifetime of the contract unless another mechanism outside this source changes it. (source: supplied source, lines 13-17)
OBSERVATION: `placeBid()` has no role restriction and is callable by any externally owned account or contract. (source: supplied source, lines 25-37)
INFERENCE: Public bidding is intended behavior, so this is not by itself an access-control defect. (source: supplied source, lines 25-37)

## limits

UNKNOWN: Whether `finalizeAuction()` being permissionless is intended by the protocol design could not be established from the supplied source alone. (source: supplied source, lines 46-52; no design specification provided)
UNKNOWN: Whether an external governance or multisig controls `chair` outside this contract could not be established. (source: supplied source, lines 13-17; no deployment or integration context provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
