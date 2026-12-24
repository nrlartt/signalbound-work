# report.md
## Unified Summary

This audit panel reviewed CorrelatorStakeVault.sol from three specialist angles: arithmetic/math, economic/share-accounting, state/timing/cooldown, and access control/governance. The math specialist identified division-by-zero risks in stake, unstake, and emergencyExit when totalShares or totalAssets is zero, underflow risks in slashOperator and emergencyExit, rounding truncation in all division operations, and asset dilution via the receive() fallback. The economic angle would assess first-depositor share inflation, rounding extraction, and slash socialized-loss distortion. The timing angle would assess cooldown bypass via emergencyExit, slash front-running, and unlockAt reset on top-up. The access angle would assess single-step coordinator transfer, zero-address risk, and unconstrained slashOperator privilege.

## Severity Rankings

1. Critical: slashOperator underflow when penalty > totalAssets (source: findings-math.md, CorrelatorStakeVault.sol line 20)
2. Critical: emergencyExit underflow when s > totalShares (source: findings-math.md, CorrelatorStakeVault.sol lines 35-37)
3. High: Division by zero in stake when totalAssets == 0 and totalShares != 0 (source: findings-math.md, CorrelatorStakeVault.sol line 15)
4. High: Division by zero in unstake and emergencyExit when totalShares == 0 (source: findings-math.md, CorrelatorStakeVault.sol lines 26 and 35)
5. Medium: Rounding truncation in all payout and minting calculations (source: findings-math.md, CorrelatorStakeVault.sol lines 15, 26, 35)
6. Medium: Asset dilution via receive() without share minting (source: findings-math.md, CorrelatorStakeVault.sol line 46)
7. Medium: Asset concentration via slashOperator without share burning (source: findings-math.md, CorrelatorStakeVault.sol line 20)

## Remediation Steps

1. Add require(totalAssets > 0) in stake before the division, or handle the first-deposit case explicitly (source: CorrelatorStakeVault.sol line 15)
2. Add require(totalShares > 0) in unstake and emergencyExit before the division (source: CorrelatorStakeVault.sol lines 26 and 35)
3. Add require(penalty <= totalAssets) in slashOperator before subtraction (source: CorrelatorStakeVault.sol line 20)
4. Add require(s <= totalShares) in emergencyExit before subtraction (source: CorrelatorStakeVault.sol line 35)
5. Consider rounding-up for payouts and rounding-down for minting to protect the protocol (source: CorrelatorStakeVault.sol lines 15, 26, 35)
6. Restrict or disable direct Ether sends via receive(), or mint shares for received Ether (source: CorrelatorStakeVault.sol line 46)
7. Add access controls and validation to coordinator transfer and slashOperator (source: CorrelatorStakeVault.sol lines 12-13 and 19-21)

## Limitations

This unified report synthesizes only the math specialist's findings. The economic, timing, and access control specialist notes were not produced in this delivery, so their severity rankings and remediation steps are not included. (source: delivery contract and paid brief)
