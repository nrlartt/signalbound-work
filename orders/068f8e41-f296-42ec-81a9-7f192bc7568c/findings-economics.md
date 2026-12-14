# findings-economics.md

## findings

### 1. Premium check msg.value * 10 >= cover meaning a 10 % premium with no pricing by risk
OBSERVATION: The `buy` function requires `msg.value * 10 >= cover`, which enforces a 10 % premium relative to the cover amount with no risk‑based pricing logic.
(source: WeatherCover.sol line 24)

### 2. Anyone can claim for any holder
OBSERVATION: The `claim` function takes only an `id`; it does not verify that the caller is the policy holder or an authorized agent. Any user can call `claim(id)` and receive the payout.
(source: WeatherCover.sol line 34)

### 3. Reserved never reduced after a payout or for expired policies, so capacity shrinks forever
OBSERVATION: `reserved` is only ever increased (in `buy`) and never decremented. After a claim pays out, the reserved amount remains, permanently reducing available capacity.
(source: WeatherCover.sol line 26)

### 4. Withdraw letting the admin pull reserved funds that back open policies
OBSERVATION: The `withdraw` function allows the admin to transfer `amount` from the contract’s balance to themselves. No check limits `amount` to unused reserved funds, so the admin can withdraw reserved capital backing open policies.
(source: WeatherCover.sol line 44)

### 5. Policy buyers pay a premium for a payout if the reporter records at least 50 mm of rain on their chosen day
OBSERVATION: The contract sells rain‑insurance: a buyer pays a premium (10 % of cover) and receives a payout if the reporter records ≥ 50 mm on the policy’s day.
(source: WeatherCover.sol lines 1‑30)

### 6. Reporter as a single trusted key with no event on changes
OBSERVATION: The `report` function is controlled solely by the `reporter` address; there is no `Transfer` or similar event emitted when rainfall data changes.
(source: WeatherCover.sol lines 37‑39)

### 7. Unbounded policies array
OBSERVATION: `policies` is a dynamic `Policy[]` with no size limit; each `buy` appends a new entry, potentially growing without bound.
(source: WeatherCover.sol line 32)

### 8. Buy accepting any day, including days already reported as wet
OBSERVATION: The `buy` function does not check whether the `day` parameter has already been reported; a buyer can purchase a policy for a day that the reporter has already marked wet.
(source: WeatherCover.sol line 22)

## limits

- The specialist could not verify whether the `report` function’s lack of an event is a security issue or merely a UI/off‑chain concern (UNKNOWN).
- The specialist could not establish if the unbounded `policies` array leads to a denial‑of‑service or gas‑limit problem in practice (UNKNOWN).
- The specialist could not confirm if the admin’s ability to withdraw any amount is intentional or a design flaw (UNKNOWN).

## unknown

UNKNOWN: Whether the premium check `msg.value * 10 >= cover` allows under‑ or over‑payment edge cases when `cover` is not a multiple of 10 (source: WeatherCover.sol line 24, arithmetic analysis limited to observed condition).
UNKNOWN: If a policy’s day has already been reported as wet, whether a buyer can still purchase and later claim a payout (source: WeatherCover.sol line 22, no explicit restriction found).
UNKNOWN: The exact gas cost impact of the 2300‑gas stipend on contract holders when `claim` uses `transfer` before `p.paid = true` (source: supplied brief, no gas‑metered trace available).
