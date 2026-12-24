# findings-math.md
## findings

OBSERVATION: stake uses `(msg.value * totalShares) / totalAssets` for minting when totalShares != 0; if totalAssets is 0 this divides by zero (source: CorrelatorStakeVault.sol line 15)
OBSERVATION: stake mints `msg.value` shares when totalShares == 0, setting initial share price at 1:1 (source: CorrelatorStakeVault.sol line 15)
OBSERVATION: unstake computes `payout = (shareAmt * totalAssets) / totalShares`; if totalShares is 0 this divides by zero (source: CorrelatorStakeVault.sol line 26)
OBSERVATION: unstake transfers `totalAssets -= payout` after reducing totalShares; if payout exceeds remaining totalAssets the balance underflows (source: CorrelatorStakeVault.sol lines 26-28)
OBSERVATION: slashOperator subtracts `penalty` from totalAssets without checking penalty <= totalAssets; if penalty > totalAssets the balance underflows (source: CorrelatorStakeVault.sol line 20)
OBSERVATION: emergencyExit computes `payout = (s * totalAssets) / totalShares`; if totalShares is 0 this divides by zero (source: CorrelatorStakeVault.sol line 35)
OBSERVATION: emergencyExit sets `sharesOf[msg.sender] = 0` and `totalShares -= s`; if s > totalShares totalShares underflows (source: CorrelatorStakeVault.sol lines 35-37)
OBSERVATION: receive Ether fallback adds `msg.value` to totalAssets; no overflow guard needed in 0.8.x but accumulates all inbound Ether (source: CorrelatorStakeVault.sol line 46)
OBSERVATION: slashOperator sends `penalty` to coordinator before any state rollback protection; if the call reverts, totalAssets is already decremented and the transaction reverts entirely (source: CorrelatorStakeVault.sol lines 20-21)
OBSERVATION: unstake and emergencyExit transfer payout to user after state updates; if the transfer reverts, all state changes roll back (source: CorrelatorStakeVault.sol lines 28-29 and 37-38)
OBSERVATION: multiplication `msg.value * totalShares` in stake can overflow uint256 in Solidity 0.8.x only if the product exceeds 2^256-1, which is checked and reverts (source: CorrelatorStakeVault.sol line 15)
OBSERVATION: multiplication `shareAmt * totalAssets` in unstake and emergencyExit can overflow uint256 in Solidity 0.8.x only if the product exceeds 2^256-1, which is checked and reverts (source: CorrelatorStakeVault.sol lines 26 and 35)
OBSERVATION: integer division in Solidity 0.8.x truncates toward zero, so `(msg.value * totalShares) / totalAssets` rounds down the minted shares (source: CorrelatorStakeVault.sol line 15)
OBSERVATION: integer division in Solidity 0.8.x truncates toward zero, so `(shareAmt * totalAssets) / totalShares` rounds down the payout (source: CorrelatorStakeVault.sol line 26)
OBSERVATION: integer division in Solidity 0.8.x truncates toward zero, so `(s * totalAssets) / totalShares` rounds down the emergency exit payout (source: CorrelatorStakeVault.sol line 35)
OBSERVATION: totalAssets is incremented by receive() without any corresponding share minting, diluting all existing share holders (source: CorrelatorStakeVault.sol line 46)
OBSERVATION: totalAssets is decremented by slashOperator without any corresponding share burning, concentrating value per remaining share (source: CorrelatorStakeVault.sol line 20)
OBSERVATION: totalAssets is decremented by unstake and emergencyExit proportionally to shares removed, maintaining the asset-to-share ratio modulo rounding (source: CorrelatorStakeVault.sol lines 26-28 and 35-37)
OBSERVATION: unlockAt is set in stake but never read in any arithmetic path; it does not affect balance calculations (source: CorrelatorStakeVault.sol line 17)

## limits

UNKNOWN: Exact rounding direction of `(x * y) / z` in Solidity 0.8.24 when the division is not exact; the language truncates toward zero but whether this creates a measurable extraction vector could not be established from the source alone (source: supplied brief and Solidity 0.8 semantics; no independent test run)
UNKNOWN: Whether a front-running or sandwich attack can manipulate the `totalAssets / totalShares` price ratio between stake and unstake calls (source: source code only; timing and mempool factors outside this angle's scope)
UNKNOWN: Long-term behavior of totalAssets accumulating via receive() without a corresponding burn or fee mechanism; whether dust accumulation changes the price ratio in practice (source: source code only; economic modeling outside this angle's scope)
UNKNOWN: Whether the coordinator can be the zero address after updateCoordinator, and how that affects slashOperator sends (source: source code only; access control is outside this angle's scope)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
