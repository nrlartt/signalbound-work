# findings-math.md

# Math findings

## findings

OBSERVATION: In `redeem`, `amount = offer * shares[msg.sender] / TOTAL_SHARE` uses integer division that truncates toward zero, so each holder receives floor(offer * shares / 1000) and the sum of all redemptions can be less than `offer`, leaving unclaimed ETH in the contract. (source: HorseShares.sol line 72)

OBSERVATION: In `redeem`, if `shares[msg.sender]` is 0, `amount` is 0 and `msg.sender.call{value: 0}("")` still executes; a zero-value call is not a division-by-zero because `TOTAL_SHARES` is a nonzero constant, but the call succeeds and emits `Redeemed` for 0. (source: HorseShares.sol lines 72-75)

OBSERVATION: In `finalize`, `acceptedShares * 10000 >= TOTAL_SHARES * ACCEPT_BPS` uses multiplication of two uint256 values; with Solidity 0.8.24 checked arithmetic, if `acceptedShares` were large enough the product could overflow and revert, but `acceptedShares` is bounded by the sum of shares added in the constructor, so overflow is not reachable from constructor inputs alone unless a single `amounts[i]` is near uint256 max. (source: HorseShares.sol lines 60-61)

OBSERVATION: In `transfer`, `shares[msg.sender] -= amount` underflows and reverts if `amount` exceeds the sender's current share balance, because Solidity 0.8.24 uses checked arithmetic and there is no `unchecked` block. (source: HorseShares.sol line 43)

OBSERVATION: In `makeOffer`, `msg.value > offer` compares the incoming ETH against the current offer; if `offer` is 0 (initial state or after `cancelOffer`), any positive `msg.value` passes, so the first offer has no minimum threshold. (source: HorseShares.sol line 48)

OBSERVATION: In `makeOffer`, `offerEnds = block.timestamp + 3 days` can overflow if `block.timestamp` is near uint256 max, but block.timestamp is bounded by practical chain time, so this is not reachable in observed operation. (source: HorseShares.sol line 53)

OBSERVATION: In `accept`, `acceptedShares += shares[msg.sender]` can overflow if `acceptedShares` is near uint256 max, but shares are bounded by constructor inputs, so overflow is not reachable from normal inputs. (source: HorseShares.sol line 66)

OBSERVATION: In the constructor, `shares[holders[i]] += amounts[i]` can overflow if `amounts[i]` is large, but there is no check that the sum of `amounts` equals `TOTAL_SHARES`, so real supply may differ from the constant used in `finalize` and `redeem`. (source: HorseShares.sol lines 36-39)

INFERENCE: Because `redeem` divides by the constant `TOTAL_SHARES` rather than the actual total supply recorded in the constructor, pro-rata slices are computed against 1000 even if the constructor allocated a different total, so redemptions may overpay or underpay relative to real ownership. (source: HorseShares.sol lines 36-39 and 72)

INFERENCE: Because `finalize` compares `acceptedShares` against `TOTAL_SHARES * ACCEPT_BPS` rather than against the real sum of shares, the sale can finalize with fewer than half of the actually issued shares if the constructor allocated less than 1000, or may never finalize if it allocated more. (source: HorseShares.sol lines 36-39 and 60-61)

INFERENCE: The truncation in `redeem` means the contract can retain dust ETH after all holders redeem, and because `shares[msg.sender]` is zeroed after the call, a holder cannot redeem again to claim the dust. (source: HorseShares.sol lines 72-75)

UNKNOWN: Whether the constructor was called with amounts summing to exactly 1000 cannot be established from the source alone; no deployment arguments are supplied. (source: HorseShares.sol constructor lines 35-39)

UNKNOWN: The exact amount of dust left in the contract after redemptions cannot be computed without knowing the offer value and the distribution of shares. (source: HorseShares.sol line 72)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This angle only covers arithmetic: rounding, precision, division by zero, and the way a number travels from an input to a balance. (source: step objective)

UNKNOWN: Vote double-counting, transfer-then-reaccept, reentrancy in `redeem`, `transfer` before zeroing, `cancelOffer` after `soldOut`, and authority issues are not assessed here because they belong to other specialist angles. (source: step objective and lane definitions)

UNKNOWN: Whether `offer * shares[msg.sender]` overflows for extreme values cannot be ruled out without knowing the maximum possible `offer` and share values at runtime. (source: HorseShares.sol line 72)
