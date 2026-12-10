# findings-economics.md

# findings-economics.md

## findings

OBSERVATION: The treasurer can call setPrice to set ethPrice to any value including 0, with no staleness check, because setPrice only requires msg.sender == treasurer and writes ethPrice = p unconditionally. (source: SkateLend.sol lines 33-36)

INFERENCE: Setting ethPrice to 0 makes borrow revert on every call because collateral * ethPrice / 1e18 evaluates to 0 and the LTV require fails, while liquidate reverts on division by zero when computing seize = repayAmount * 1e18 / ethPrice, so a zero price freezes both borrowing and liquidation. (source: SkateLend.sol lines 44-45, 66-67)

INFERENCE: A treasurer who sets ethPrice above market can let members borrow more than their collateral is worth, and a treasurer who sets ethPrice below market can make healthy positions appear unhealthy and trigger liquidation, because all LTV and health math derives from the single treasurer-controlled ethPrice. (source: SkateLend.sol lines 44-45, 60-61, 66-67)

UNKNOWN: Whether the treasurer is a multi-sig, time-locked, or otherwise constrained address cannot be determined from the source, so the practical exploitability of price manipulation is not established. (source: SkateLend.sol lines 33-36; no treasurer governance constraints visible)

OBSERVATION: borrow computes the LTV limit as collateral[msg.sender] * ethPrice / 1e18 * LTV_BPS / 10000, performing division by 1e18 before multiplying by LTV_BPS, which truncates the ETH value to whole rink tokens before applying the 7500 bps ratio. (source: SkateLend.sol line 45)

INFERENCE: The division-before-multiplication ordering loses precision and understates the borrowable amount relative to the intended 75 percent LTV, so members can borrow slightly less than the policy allows rather than more; this is a precision loss favoring the protocol, not an over-borrow. (source: SkateLend.sol line 45)

OBSERVATION: healthy compares debt[who] * 10000 against collateral[who] * ethPrice / 1e18 * LIQ_BPS, where the right side is already expressed in rink tokens (collateral value in tokens times the 8000 bps liquidation threshold) while the left side multiplies raw debt by 10000, mixing units. (source: SkateLend.sol line 60-61)

INFERENCE: Because debt is denominated in rink tokens and the right side is also in rink tokens, multiplying debt by 10000 inflates the left side by 10000x, so healthy returns false for positions that are actually within the liquidation threshold, causing premature liquidation eligibility. (source: SkateLend.sol line 60-61)

OBSERVATION: liquidate computes seize = repayAmount * 1e18 / ethPrice * (10000 + BONUS_BPS) / 10000 without checking that seize <= collateral[who], then executes collateral[who] -= seize. (source: SkateLend.sol lines 66-68)

INFERENCE: If seize exceeds the member's collateral, the subtraction underflows and the entire transaction reverts, so a liquidation request with a large repayAmount against a lightly collateralized position fails entirely rather than seizing available collateral. (source: SkateLend.sol lines 66-68)

INFERENCE: Because seize is not capped at collateral, a liquidator could attempt to seize more ETH than the debt is worth when ethPrice is low or repayAmount is large, but the underflow revert prevents actual overpayment; the economic loss is bounded to failed transactions. (source: SkateLend.sol lines 66-68)

UNKNOWN: Whether liquidate can be called by the borrower on themselves (self-liquidation) is not explicitly addressed by a check in the source; the function only requires !healthy(who), so self-liquidation is not ruled out by the visible code but its economic effect depends on external state not shown. (source: SkateLend.sol lines 62-69; no caller restriction visible)

OBSERVATION: repay calls rinkToken.transferFrom(msg.sender, address(this), amount) and then unconditionally executes debt[msg.sender] -= amount, with no check that amount <= debt[msg.sender]. (source: SkateLend.sol lines 52-53)

INFERENCE: If the token transfer succeeds but amount exceeds the outstanding debt, the debt subtraction underflows and reverts, so over-repayment fails atomically and no debt is actually reduced below zero; the ignored return value of transferFrom means a failed transfer would still proceed to reduce debt, but Solidity 0.8 reverts on underflow regardless. (source: SkateLend.sol lines 52-53)

OBSERVATION: borrow calls rinkToken.transfer(msg.sender, amount) after updating debt and after the LTV require, without checking the return value of transfer, and there is no check that the contract holds enough rink tokens to cover the borrow. (source: SkateLend.sol lines 44-46)

INFERENCE: If the rink token contract reverts on transfer or returns false without reverting, the borrow succeeds in state (debt increased) while the member receives no tokens, because the return value is ignored; if the contract holds insufficient tokens, a standard ERC20 transfer reverts and the whole borrow rolls back, so no tokens are minted beyond supply. (source: SkateLend.sol lines 44-46)

UNKNOWN: The total supply of rink tokens held by the contract and the token contract's behavior on transfer failure (revert vs return false) are not visible in the supplied source, so whether a borrow can leave debt increased without token delivery cannot be established from this file alone. (source: SkateLend.sol lines 44-46; token contract not supplied)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: The economics angle cannot assess reentrancy through withdraw's call-before-update, because that ordering is in the withdraw function and the reentrancy lane is assigned to another specialist. (source: SkateLend.sol lines 49-53; reentrancy angle not this one)

UNKNOWN: The economics angle cannot assess ignored return values in transfer/transferFrom beyond the repay and borrow observations already recorded, because those instances are the only ones visible in this file and the token-handling lane is assigned to another specialist. (source: SkateLend.sol lines 44-46, 52-53; token-handling angle not this one)

UNKNOWN: The economics angle cannot assess whether liquidations pay out more ETH than the debt is worth in a completed (non-reverting) transaction, because the seize underflow reverts before any transfer executes, so no final-balance trace of overpayment exists in the source. (source: SkateLend.sol lines 66-69; no completed overpayment trace visible)

UNKNOWN: The economics angle cannot verify final balances after any proposed exploit because no execution trace or proof record was supplied for this source. (source: no reviewed runtime proof matches the supplied source)
