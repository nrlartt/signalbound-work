# SkateLend merged audit

## Summary

This step merged the four specialist notes (math, permissions, economics, control) into one ranked report. It did not create the original findings (steps 1-4 did that) and did not compile, run, deploy, or test the contract.

## Findings ranked worst first

### 1. Critical — treasurer can set ethPrice to 0, freezing borrow and liquidate
OBSERVATION: setPrice requires only msg.sender == treasurer and writes ethPrice = p unconditionally, so the treasurer can set ethPrice to 0. (source: SkateLend.sol lines 33-34)
OBSERVATION: borrow computes collateral[msg.sender] * ethPrice / 1e18 * LTV_BPS / 10000, which evaluates to 0 when ethPrice is 0, so the LTV require fails and every borrow reverts. (source: SkateLend.sol lines 41-42)
OBSERVATION: liquidate computes seize = repayAmount * 1e18 / ethPrice * (10000 + BONUS_BPS) / 10000, which divides by ethPrice and reverts on division by zero when ethPrice is 0. (source: SkateLend.sol line 70)
INFERENCE: A treasurer setting ethPrice to 0 freezes both borrowing and liquidation indefinitely until the price is changed, denying all members access to the protocol. (source: observations at lines 33-34, 41-42, 70)
UNKNOWN: Whether the treasurer is an EOA, multisig, or time-locked contract cannot be determined from source alone, so practical exploitability of this trust boundary is not established. (source: SkateLend.sol lines 22-27; no deployment context supplied)

### 2. High — healthy() mixes units and reports almost every position unhealthy
OBSERVATION: healthy() compares debt[who] * 10000 against collateral[who] * ethPrice / 1e18 * LIQ_BPS, where the right side is already in rink tokens while the left side multiplies raw debt by 10000. (source: SkateLend.sol line 62)
INFERENCE: The left side is inflated 10000x relative to the right side, so healthy() returns false for positions that are within the 80% liquidation threshold, making them prematurely eligible for liquidation. Example: at ethPrice 1e18, 1 ETH collateral and 8000 debt gives 80000000 <= 800000000000000000000000, which is true, but the intended comparison should be 8000 <= 8000; the unit mix distorts the threshold. (source: SkateLend.sol line 62)
UNKNOWN: Whether any member has actually been liquidated because of this cannot be established without runtime state traces. (source: SkateLend.sol line 62; no runtime state provided)

### 3. High — liquidate seizes collateral without capping at the member's balance
OBSERVATION: liquidate computes seize = repayAmount * 1e18 / ethPrice * (10000 + BONUS_BPS) / 10000 with no cap at collateral[who], then executes collateral[who] -= seize. (source: SkateLend.sol lines 70-72)
INFERENCE: If seize exceeds collateral[who], the subtraction underflows and the entire transaction reverts, so a liquidator can deny liquidation of an unhealthy position by choosing a repayAmount that makes seize larger than the member's collateral. (source: SkateLend.sol lines 70-72)
UNKNOWN: Whether seize exceeding collateral is reachable depends on runtime values of repayAmount, ethPrice, and collateral, which cannot be determined without state traces. (source: SkateLend.sol lines 70-72; no runtime state provided)

### 4. High — withdraw sends ETH before the LTV check, enabling re-entrant borrow
OBSERVATION: withdraw reduces collateral[msg.sender], then sends ETH via msg.sender.call{value: amount}, then checks LTV. (source: SkateLend.sol lines 50-53)
INFERENCE: A re-entrant call from the ETH recipient can execute borrow before the LTV check runs, potentially borrowing against collateral that has already been reduced; because the outer transaction reverts if the LTV check fails, the net effect is a failed transaction rather than a confirmed drain, but the ordering violates checks-effects-interactions. (source: SkateLend.sol lines 50-53)
UNKNOWN: Whether a re-entrant borrow during withdraw can actually drain funds cannot be established from source alone because the rinkToken implementation and the caller's fallback are not supplied. (source: SkateLend.sol lines 50-53; no token or caller implementation provided)

### 5. Medium — ignored return values on rinkToken.transfer and transferFrom
OBSERVATION: borrow calls rinkToken.transfer(msg.sender, amount) without checking the boolean return. (source: SkateLend.sol line 43)
OBSERVATION: repay calls rinkToken.transferFrom(msg.sender, address(this), amount) without checking the boolean return. (source: SkateLend.sol line 56)
OBSERVATION: liquidate calls rinkToken.transferFrom(msg.sender, address(this), repayAmount) without checking the boolean return. (source: SkateLend.sol line 69)
INFERENCE: If the token returns false without reverting, the contract records debt changes or token transfers that did not actually occur, creating an imbalance between recorded debt and tokens held. If the token reverts, the calls fail and roll back, which is safe but blocks the operation. (source: SkateLend.sol lines 43, 56, 69)
UNKNOWN: Whether rinkToken reverts or returns false on failure cannot be determined because the token implementation is not supplied. (source: SkateLend.sol lines 43, 56, 69; token contract not provided)

### 6. Medium — repay and liquidate allow amounts that underflow debt
OBSERVATION: repay executes debt[msg.sender] -= amount with no guard that amount <= debt[msg.sender]. (source: SkateLend.sol line 57)
OBSERVATION: liquidate executes debt[who] -= repayAmount with no guard that repayAmount <= debt[who]. (source: SkateLend.sol line 71)
INFERENCE: Repaying or liquidating more than the outstanding debt underflows and reverts, blocking the operation rather than draining funds; the underflow is a denial-of-service on over-payment, not a balance manipulation. (source: SkateLend.sol lines 57, 71)
UNKNOWN: Whether an attacker can force an over-repayment or over-liquidation against another member's account cannot be established without allowance and runtime state details. (source: SkateLend.sol lines 57, 71; no allowance or runtime state provided)

### 7. Medium — borrow has no check that the contract holds enough rink tokens
OBSERVATION: borrow calls rinkToken.transfer(msg.sender, amount) without verifying the contract's rink token balance covers amount. (source: SkateLend.sol line 43)
INFERENCE: If the contract's rink token balance is less than amount, a standard ERC20 transfer reverts and the borrow rolls back; the contract cannot lend tokens it does not hold. (source: SkateLend.sol line 43)
UNKNOWN: The rink token balance held by the contract is not specified in the source, so whether borrows can succeed at current prices cannot be established. (source: SkateLend.sol lines 1-74; no funding or balance function present)

### 8. Medium — liquidate pays out ETH without checking contract reserves
OBSERVATION: liquidate sends seize ETH via payable(msg.sender).transfer(seize) without checking that the contract holds at least seize ETH. (source: SkateLend.sol line 73)
INFERENCE: If the contract's ETH balance is less than seize, the transfer reverts and the liquidation fails; the contract cannot pay out more ETH than it holds. (source: SkateLend.sol line 73)
UNKNOWN: The contract's ETH balance is not specified in the source, so whether liquidation payouts can succeed cannot be established. (source: SkateLend.sol lines 1-74; no balance information provided)

### 9. Low — borrow mutates debt before the LTV require
OBSERVATION: borrow executes debt[msg.sender] += amount before the require() that enforces the LTV limit. (source: SkateLend.sol lines 41-42)
INFERENCE: If the require reverts, the debt increment is rolled back by the revert, so no persistent over-borrow remains; the ordering is a semantic deviation from check-then-update but not a fund loss. (source: SkateLend.sol lines 41-42)
UNKNOWN: None beyond the general reentrancy unknown at finding 4.

### 10. Low — LTV division ordering loses precision
OBSERVATION: borrow computes collateral[msg.sender] * ethPrice / 1e18 * LTV_BPS / 10000, dividing by 1e18 before multiplying by LTV_BPS. (source: SkateLend.sol line 42)
INFERENCE: The division discards the fractional basis-point portion of the collateral value and understates the borrowable amount, so members can borrow slightly less than the 75% policy allows; this favors the protocol and is not an over-borrow. (source: SkateLend.sol line 42)
UNKNOWN: The cumulative precision loss across many borrows cannot be quantified without runtime traces. (source: SkateLend.sol line 42; no runtime state provided)

### 11. Low — liquidate truncates the ETH value before applying the bonus
OBSERVATION: liquidate computes seize = repayAmount * 1e18 / ethPrice * (10000 + BONUS_BPS) / 10000, dividing by ethPrice before the bonus multiplication. (source: SkateLend.sol line 70)
INFERENCE: The truncation understates the seize amount relative to applying the bonus first, reducing the liquidator's payout by up to the fractional ETH portion; this is a precision loss against the liquidator, not an overpayment. (source: SkateLend.sol line 70)
UNKNOWN: The actual payout difference depends on runtime values of repayAmount and ethPrice. (source: SkateLend.sol line 70; no runtime state provided)

### 12. Low — no restriction on self-liquidation
OBSERVATION: liquidate has no check that msg.sender != who, so a member may call liquidate on themselves. (source: SkateLend.sol lines 68-73)
INFERENCE: Self-liquidation is only possible when the position is already unhealthy due to require(!healthy(who)); whether it extracts value beyond normal liquidation economics is not established from source alone. (source: SkateLend.sol lines 68-73)
UNKNOWN: The economic effect of self-liquidation depends on external state not shown in the source. (source: SkateLend.sol lines 68-73; no runtime state provided)

## What could not be checked

UNKNOWN: Whether the contract's rink token and ETH reserves are sufficient to cover borrows and liquidation payouts could not be checked, because no deposit or token-funding function exists in the supplied source and no initial balances are specified. (source: SkateLend.sol lines 1-74; no funding function present)
UNKNOWN: Whether ethPrice can be manipulated by an outside oracle or market feed could not be checked, because setPrice is the only price-setting mechanism and it is restricted to the treasurer; no off-chain price source is visible in the source. (source: SkateLend.sol lines 33-34)
UNKNOWN: Whether reentrancy through rinkToken.transfer or transferFrom can re-enter SkateLend functions could not be checked, because the IERC20Lite token implementation is not supplied and its behavior on transfer is unknown. (source: SkateLend.sol lines 43, 56, 69; token implementation not provided)
UNKNOWN: Whether the treasurer address is a contract or EOA, and whether it could be compromised, could not be checked from the source alone. (source: SkateLend.sol line 28)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
