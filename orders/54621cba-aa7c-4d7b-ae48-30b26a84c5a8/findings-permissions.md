# Permissions findings

## Findings

### 1. Oracle update path has no access control (highest severity from permissions angle)
OBSERVATION: `setOracle(address nextOracle)` is declared `external` at line 54 and assigns `oracle = IPriceOracle(nextOracle)` at line 55 with no caller check. (source: MarginVaultLite.sol lines 54-56)
OBSERVATION: `borrowUsd`, `withdrawCollateral`, and `liquidate` read `oracle.latestPrice()` at lines 27, 38, and 44 respectively. (source: MarginVaultLite.sol lines 26-31, 33-41, 43-52)
INFERENCE: The supplied source allows any caller to change the oracle address, so the oracle-selection permission boundary is not enforced in code. (source: MarginVaultLite.sol lines 54-56, 27, 38, 44)
UNKNOWN: Whether the oracle should be admin-restricted or governed by another mechanism cannot be established from the supplied source. (source: supplied Solidity source and brief; no specification or deployment configuration provided)

### 2. Declared admin role is never enforced
OBSERVATION: `admin` is declared as a public state variable at line 9 and assigned `admin = msg.sender` in the constructor at line 17. (source: MarginVaultLite.sol lines 9, 16-19)
OBSERVATION: No function in the supplied contract compares `msg.sender` to `admin` or otherwise uses `admin` for authorization. (source: MarginVaultLite.sol lines 9, 16-19, 21-56)
INFERENCE: The presence of `admin` indicates an intended privileged role, but no privilege check is implemented for that role in the supplied source. (source: MarginVaultLite.sol lines 9, 16-19, 21-56)

### 3. Liquidation is callable by any address when the health condition fails
OBSERVATION: `liquidate(address user, uint256 repayUsd)` is declared `external` at line 43 and contains no caller authorization check; it only requires `debtUsd[user] > maxBorrow` at line 46. (source: MarginVaultLite.sol lines 43-52)
INFERENCE: From the permissions angle, liquidation is permissionless in the supplied source; whether this is intended or a missing liquidator-role restriction cannot be determined. (source: MarginVaultLite.sol lines 43-52 and supplied brief)

### 4. User-position functions are scoped to the caller
OBSERVATION: `depositCollateral()` credits `msg.sender` at line 23 and accepts no user parameter. (source: MarginVaultLite.sol lines 21-24)
OBSERVATION: `borrowUsd(uint256 usdAmount)` reads and writes `collateralEth[msg.sender]` and `debtUsd[msg.sender]` at lines 28-30 with no target-user parameter. (source: MarginVaultLite.sol lines 26-31)
OBSERVATION: `withdrawCollateral(uint256 ethAmount)` reads and writes only `msg.sender`-keyed state and sends ETH to `msg.sender` at lines 34-41. (source: MarginVaultLite.sol lines 33-41)
INFERENCE: These three paths do not expose a direct cross-account state mutation parameter; caller scope is limited to `msg.sender` for the shown state writes. (source: MarginVaultLite.sol lines 21-41)

## Limits
UNKNOWN: The intended role model (admin-gated oracle updates, permissionless liquidation, or other governance) could not be established from the supplied source alone. (source: supplied Solidity source and brief; no tests, deployment scripts, or specification provided)
UNKNOWN: No reviewed runtime proof record was supplied for this source, so source-bound exploit traces could not be cited. (source: supplied source and limited proof catalogue)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
