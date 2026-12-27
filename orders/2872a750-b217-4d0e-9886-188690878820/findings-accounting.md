# Accounting Findings - TerraceWaterTreasury

## Findings

### 1. dripDebt overwritten before settling unclaimed rewards on deposit
OBSERVATION: In `joinAndDeposit()`, after minting shares, the code sets `dripDebt[msg.sender] = (shares[msg.sender] * accDripPerShare) / 1e18` using the sender's post-deposit share total. (source: TerraceWaterTreasury.sol lines 27-30)
OBSERVATION: The function does not compute or transfer any previously accrued drip (`(shares[msg.sender_before_mint] * accDripPerShare) / 1e18 - dripDebt[msg.sender_before_mint]`) before overwriting `dripDebt`. (source: TerraceWaterTreasury.sol lines 19-31)
INFERENCE: For a returning member with positive shares and a nonzero `accDripPerShare` increase since last settlement, the unclaimed accrued drip amount is removed from the user's claimable accounting because the new debt is set to the full accrued value of the enlarged share balance. (source: TerraceWaterTreasury.sol lines 27-30)
INFERENCE: This is an accounting state-transition defect (lost claimable yield) rather than a rounding-only effect. (source: TerraceWaterTreasury.sol lines 19-31)

### 2. Share dilution from balance including msg.value
OBSERVATION: `joinAndDeposit()` computes `minted = totalPoolShares == 0 ? msg.value : (msg.value * totalPoolShares) / address(this).balance` while `msg.value` is already included in `address(this).balance`. (source: TerraceWaterTreasury.sol lines 21, 27)
OBSERVATION: The minted amount is added to `shares[msg.sender]` and `totalPoolShares`, then used to compute the new `dripDebt`. (source: TerraceWaterTreasury.sol lines 28-30)
INFERENCE: Because integer division rounds down in Solidity 0.8, the minted share count is truncated; the depositor receives floor-shares and the unrounded remainder remains economically with pre-existing shareholders via the share/total ratio. (source: TerraceWaterTreasury.sol line 2; TerraceWaterTreasury.sol lines 27-29)
INFERENCE: Using `address(this).balance` (which includes the deposit) rather than a pre-deposit balance makes the input-to-share conversion depend on the inflated denominator; the exact economic distortion depends on prior balance/share state and cannot be fully quantified without a concrete trace. (source: TerraceWaterTreasury.sol line 27)

### 3. Rounding leakage in drip distribution and withdrawal
OBSERVATION: `distributeDrip()` updates `accDripPerShare += (msg.value * 1e18) / totalPoolShares` and computes per-member owed as `(shares[m] * accDripPerShare) / 1e18 - dripDebt[m]`. (source: TerraceWaterTreasury.sol lines 35-41)
OBSERVATION: `withdrawAll()` computes `payout = (s * address(this).balance) / totalPoolShares`. (source: TerraceWaterTreasury.sol lines 54-60)
INFERENCE: Integer division truncates at each step, so small wei remainders can accumulate in contract balance rather than being paid out; the accounting does not track or redistribute this dust. (source: TerraceWaterTreasury.sol lines 35-41, 54-60)

## Limits
UNKNOWN: Exact wei-level loss/gain for the deposit minting and drip rounding behaviors was not quantified for concrete states because no concrete transaction trace or test execution was provided. (source: TerraceWaterTreasury.sol lines 19-62; no executable trace provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no exploit or safety claim is asserted as executed/proven. (source: task semantic evidence policy; supplied source only)
