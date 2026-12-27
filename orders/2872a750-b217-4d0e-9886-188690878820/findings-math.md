# Math Findings - TerraceWaterTreasury

## Findings

### 1. Deposit overwrites drip debt using new share total, discarding prior accrued drip delta (math/state transition)
OBSERVATION: In `joinAndDeposit()`, after minting shares, the code sets `dripDebt[msg.sender] = (shares[msg.sender] * accDripPerShare) / 1e18` using the sender's post-deposit share total. (source: TerraceWaterTreasury.sol lines 27-30)
OBSERVATION: The function does not compute or transfer any previously accrued drip (`(shares[msg.sender_before_mint] * accDripPerShare) / 1e18 - dripDebt[msg.sender_before_mint]`) before overwriting `dripDebt`. (source: TerraceWaterTreasury.sol lines 19-31)
INFERENCE: For a returning member with positive shares and a nonzero `accDripPerShare` increase since last settlement, the unclaimed accrued drip amount is removed from the user's claimable accounting because the new debt is set to the full accrued value of the enlarged share balance; this is a value-loss math transition, not a rounding-only effect. (source: TerraceWaterTreasury.sol lines 27-30)
INFERENCE: Under Solidity 0.8.24 checked arithmetic, this overwrite itself does not wrap; the loss is caused by the formula/order, not overflow. (source: TerraceWaterTreasury.sol line 2; TerraceWaterTreasury.sol lines 27-30)

### 2. Minting formula uses post-deposit balance as denominator, causing rounding-down dilution and input-to-share distortion
OBSERVATION: `joinAndDeposit()` computes `minted = totalPoolShares == 0 ? msg.value : (msg.value * totalPoolShares) / address(this).balance` while `msg.value` is already included in `address(this).balance`. (source: TerraceWaterTreasury.sol lines 21, 27)
OBSERVATION: The minted amount is added to `shares[msg.sender]` and `totalPoolShares`, then used to compute the new `dripDebt`. (source: TerraceWaterTreasury.sol lines 28-30)
INFERENCE: Because integer division rounds down in Solidity 0.8, the minted share count is truncated; the depositor receives floor-shares and the unrounded remainder remains economically with pre-existing shareholders via the share/total ratio. (source: TerraceWaterTreasury.sol line 2; TerraceWaterTreasury.sol lines 27-29)
INFERENCE: Using `address(this).balance` (which includes the deposit) rather than a pre-deposit balance makes the input-to-share conversion depend on the inflated denominator; the exact economic distortion depends on prior balance/share state and cannot be fully quantified without a concrete trace. (source: TerraceWaterTreasury.sol line 27)

### 3. Drip distribution uses 1e18 precision with integer truncation; remainder ETH can remain undistributed by accounting
OBSERVATION: `distributeDrip()` requires `msg.value > 0 && totalPoolShares > 0` and updates `accDripPerShare += (msg.value * 1e18) / totalPoolShares`. (source: TerraceWaterTreasury.sol lines 35-36)
OBSERVATION: For each member, owed is computed as `(shares[m] * accDripPerShare) / 1e18 - dripDebt[m]`, debt is reset to `(shares[m] * accDripPerShare) / 1e18`, and `owed` is pushed via `call`. (source: TerraceWaterTreasury.sol lines 37-43)
INFERENCE: The `accDripPerShare` increment is truncated by integer division, so `(msg.value * 1e18) % totalPoolShares` precision is dropped from the per-share accumulator; this can leave a small wei remainder in the contract not attributable by the drip-debt formula. (source: TerraceWaterTreasury.sol lines 36, 39-41)
INFERENCE: The per-member owed calculation also truncates on division by `1e18`, creating additional small rounding dust that accumulates in contract balance rather than being paid out. (source: TerraceWaterTreasury.sol lines 39-41)

### 4. Checked subtraction in drip payout can revert when debt exceeds accrued (arithmetic revert propagation)
OBSERVATION: `distributeDrip()` computes `uint256 owed = (shares[m] * accDripPerShare) / 1e18 - dripDebt[m]` with no `unchecked` block. (source: TerraceWaterTreasury.sol lines 39-40)
OBSERVATION: `joinAndDeposit()` sets `dripDebt[msg.sender]` to `(shares[msg.sender] * accDripPerShare) / 1e18` after increasing shares. (source: TerraceWaterTreasury.sol lines 28-30)
INFERENCE: If a member's stored `dripDebt` is greater than the currently accrued `(shares[m] * accDripPerShare) / 1e18`, the subtraction in `distributeDrip()` will underflow and revert under Solidity 0.8 checked arithmetic, rolling back the entire distribution call including any prior state updates in that transaction. (source: TerraceWaterTreasury.sol line 2; TerraceWaterTreasury.sol lines 36, 39-43)
UNKNOWN: Whether any reachable non-malicious state produces `dripDebt > accrued` solely through the visible arithmetic paths (as opposed to the already-noted overwrite/order behavior) is not fully established. (source: TerraceWaterTreasury.sol lines 19-44; no executable trace provided)

### 5. Withdraw payout formula rounds down and relies on nonzero total shares invariant
OBSERVATION: `withdrawAll()` requires `s > 0`, computes `payout = (s * address(this).balance) / totalPoolShares`, sets shares to zero, decreases `totalPoolShares`, then transfers `payout`. (source: TerraceWaterTreasury.sol lines 54-60)
OBSERVATION: `totalPoolShares` is increased by minted shares on deposit and decreased by withdrawn shares on withdrawal. (source: TerraceWaterTreasury.sol lines 28-29, 57-58)
INFERENCE: When `s > 0`, the code's own share accounting implies `totalPoolShares >= s > 0`, so division by zero is guarded by the current state transitions; integer division rounds payout down, leaving dust in the contract. (source: TerraceWaterTreasury.sol lines 27-29, 54-58)
UNKNOWN: A complete invariant proof that `totalPoolShares` can never be zero while any member has nonzero shares under all reachable sequences is not established from this source-only review. (source: TerraceWaterTreasury.sol lines 19-62; no independent formal proof or reviewed runtime proof)

## Limits
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploit or safety claim is asserted as executed/proven. (source: task semantic evidence policy; supplied source only)
UNKNOWN: Exact wei-level loss/gain for the deposit minting and drip rounding behaviors was not quantified for concrete states because no concrete transaction trace or test execution was provided. (source: TerraceWaterTreasury.sol lines 19-62; no executable trace provided)
UNKNOWN: Gas-cost behavior of the member loop was not assessed because it is outside the math angle. (source: TerraceWaterTreasury.sol lines 37-43; angle boundary)
UNKNOWN: Access-control and governance implications (including director initialization/halt authority) were not assessed because they are outside the math angle. (source: TerraceWaterTreasury.sol lines 15-17, 47-50; angle boundary)
