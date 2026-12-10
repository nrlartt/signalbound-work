# findings-math.md

# Math findings

## findings

OBSERVATION: In borrow(), the LTV check computes collateral[msg.sender] * ethPrice / 1e18 * LTV_BPS / 10000, performing division by 1e18 before multiplying by LTV_BPS, which discards the fractional basis-point portion of the collateral value and understates the borrowable amount. (source: SkateLend.sol line 42)

INFERENCE: Because division happens before the LTV multiplication, a member with 1 ETH collateral at ethPrice 1e18 can borrow at most 7499 rink tokens instead of 7500, losing 1 token of precision per 1e18 price unit; the error grows with larger collateral and lower prices. (source: SkateLend.sol line 42)

OBSERVATION: In healthy(), debt[who] * 10000 is compared against collateral[who] * ethPrice / 1e18 * LIQ_BPS, mixing debt in raw token units with collateral value already converted to rink tokens, so the two sides of the inequality are not denominated in the same unit. (source: SkateLend.sol line 62)

INFERENCE: The unit mismatch makes healthy() return incorrect results: at ethPrice 1e18 and LIQ_BPS 8000, a position with 1 ETH collateral and 8000 debt is reported healthy (80000000 <= 800000000000000000000000) although its debt equals 100% of collateral value, far above the 80% liquidation threshold. (source: SkateLend.sol line 62)

OBSERVATION: In liquidate(), seize is computed as repayAmount * 1e18 / ethPrice * (10000 + BONUS_BPS) / 10000 with no cap at collateral[who], and collateral[who] -= seize follows without a guard. (source: SkateLend.sol lines 70-72)

INFERENCE: If seize exceeds collateral[who], the subtraction underflows and the entire transaction reverts, so a liquidator can deny liquidation of an unhealthy position by choosing a repayAmount that makes seize larger than the member's collateral. (source: SkateLend.sol lines 70-72)

OBSERVATION: In liquidate(), if ethPrice is 0, the expression repayAmount * 1e18 / ethPrice performs division by zero and reverts. (source: SkateLend.sol line 70)

INFERENCE: A treasurer who sets ethPrice to 0 makes every liquidation revert, blocking liquidation of unhealthy positions indefinitely until the price is changed. (source: SkateLend.sol lines 33-34, 70)

OBSERVATION: In borrow(), the require() check is evaluated after debt[msg.sender] += amount, so the state is mutated before the LTV limit is enforced. (source: SkateLend.sol lines 41-42)

INFERENCE: If the LTV require() reverts, the debt increment is rolled back by the revert, so no persistent over-borrow remains; however, the ordering means the check observes the post-increment debt rather than the pre-increment debt, which is a semantic deviation from a check-then-update pattern. (source: SkateLend.sol lines 41-42)

OBSERVATION: In withdraw(), the LTV require() is evaluated after the ETH call{value: amount} transfer, so the collateral reduction and ETH send occur before the health check. (source: SkateLend.sol lines 50-53)

INFERENCE: If the LTV require() reverts after the ETH transfer, the entire transaction reverts including the ETH send, so no net ETH leaves the contract; the ordering is a defensive concern rather than a proven fund loss. (source: SkateLend.sol lines 50-53)

OBSERVATION: In repay(), debt[msg.sender] -= amount has no guard that amount <= debt[msg.sender], so repaying more than owed underflows and reverts. (source: SkateLend.sol line 57)

INFERENCE: A member who repays more than their debt causes a revert, which blocks repayment rather than draining funds; the underflow is a denial-of-service on over-repayment, not a balance manipulation. (source: SkateLend.sol line 57)

OBSERVATION: In borrow(), rinkToken.transfer(msg.sender, amount) is called without checking its boolean return value. (source: SkateLend.sol line 43)

INFERENCE: If the rink token reverts on failure, the borrow reverts; if it returns false without reverting, the borrow succeeds while the member may not receive tokens, but the contract cannot distinguish the two cases from source alone. (source: SkateLend.sol line 43)

OBSERVATION: In repay(), rinkToken.transferFrom(msg.sender, address(this), amount) is called without checking its boolean return value. (source: SkateLend.sol line 56)

INFERENCE: If the token returns false without reverting, the contract records the repayment and reduces debt without actually receiving tokens, understating the member's debt relative to tokens held by the contract. (source: SkateLend.sol line 56)

OBSERVATION: In liquidate(), rinkToken.transferFrom(msg.sender, address(this), repayAmount) is called without checking its boolean return value. (source: SkateLend.sol line 69)

INFERENCE: If the token returns false without reverting, the liquidator's debt is reduced and the member's collateral is seized while the contract may not receive the repaid tokens, creating an imbalance between debt reduction and token inflow. (source: SkateLend.sol line 69)

OBSERVATION: In liquidate(), debt[who] -= repayAmount has no guard that repayAmount <= debt[who], so liquidating with repayAmount greater than the member's debt underflows and reverts. (source: SkateLend.sol line 71)

INFERENCE: A liquidator who supplies too large a repayAmount causes a revert, which blocks that liquidation attempt; it does not by itself drain funds. (source: SkateLend.sol line 71)

OBSERVATION: In liquidate(), collateral[who] -= seize has no guard that seize <= collateral[who], so a seize larger than the member's collateral underflows and reverts. (source: SkateLend.sol line 72)

INFERENCE: This is the same underflow condition as the missing cap on seize; it reverts the transaction and prevents the liquidation from completing. (source: SkateLend.sol line 72)

OBSERVATION: In liquidate(), payable(msg.sender).transfer(seize) sends ETH with a fixed 2300-gas stipend, which may fail if the liquidator is a contract with a non-payable fallback or a fallback that needs more gas. (source: SkateLend.sol line 73)

INFERENCE: A transfer failure reverts the liquidation, so contract liquidators that cannot accept plain transfers are unable to liquidate; this is a delivery limitation, not a reentrancy vector, because state updates precede the transfer. (source: SkateLend.sol line 73)

OBSERVATION: In borrow(), there is no check that the contract holds at least amount of rink tokens before calling rinkToken.transfer(msg.sender, amount). (source: SkateLend.sol line 43)

INFERENCE: If the contract's rink token balance is less than amount, the transfer reverts (for a standard ERC20), blocking the borrow; the contract cannot lend tokens it does not hold. (source: SkateLend.sol line 43)

OBSERVATION: In liquidate(), seize is computed as repayAmount * 1e18 / ethPrice * (10000 + BONUS_BPS) / 10000, where the division by ethPrice occurs before the bonus multiplication, truncating the ETH value of the repaid tokens before the 10% bonus is applied. (source: SkateLend.sol line 70)

INFERENCE: The truncation understates the seize amount relative to computing the bonus first, reducing the liquidator's payout by up to the fractional ETH portion; this is a precision loss against the liquidator, not an overpayment. (source: SkateLend.sol line 70)

OBSERVATION: In liquidate(), there is no check that seize worth of ETH is available in the contract before payable(msg.sender).transfer(seize). (source: SkateLend.sol line 73)

INFERENCE: If the contract's ETH balance is less than seize, the transfer reverts and the liquidation fails; the contract cannot pay out more ETH than it holds. (source: SkateLend.sol line 73)

OBSERVATION: In liquidate(), there is no restriction preventing msg.sender from being equal to who, so a member may call liquidate on themselves. (source: SkateLend.sol lines 68-73)

INFERENCE: Self-liquidation would reduce the member's own debt and collateral and send them ETH, but the require(!healthy(who)) gate means it is only possible when the position is already unhealthy; whether this extracts value beyond normal liquidation economics is not established from source alone. (source: SkateLend.sol lines 68-73)

OBSERVATION: In liquidate(), there is no limit on repayAmount relative to the member's debt, so a liquidator may repay only part of the debt and seize a proportional amount of collateral with bonus. (source: SkateLend.sol lines 68-72)

INFERENCE: Partial liquidations reduce the member's collateral by seize including the 10% bonus while reducing debt by only repayAmount, which can leave the position less healthy or push it further toward liquidation; whether the position becomes unliquidatable or more vulnerable is not established from source alone. (source: SkateLend.sol lines 68-72)

OBSERVATION: In liquidate(), seize can exceed the ETH value of repayAmount because of the (10000 + BONUS_BPS) / 10000 bonus, and there is no cap tying seize to the value of the debt repaid. (source: SkateLend.sol line 70)

INFERENCE: The liquidator receives seize worth of ETH for repayAmount worth of tokens, with the bonus paid from the member's collateral; whether the payout exceeds the debt's value in a way that harms the protocol depends on the contract's ETH reserves and price feed, which are not constrained in the source. (source: SkateLend.sol line 70)

## limits

UNKNOWN: Whether the contract's rink token and ETH reserves are sufficient to cover borrows and liquidation payouts could not be checked, because no deposit or token-funding function exists in the supplied source and no initial balances are specified. (source: SkateLend.sol lines 1-74; no funding function present)

UNKNOWN: Whether ethPrice can be manipulated by an outside oracle or market feed could not be checked, because setPrice is the only price-setting mechanism and it is restricted to the treasurer; no off-chain price source is visible in the source. (source: SkateLend.sol lines 33-34)

UNKNOWN: Whether reentrancy through rinkToken.transfer or transferFrom can re-enter SkateLend functions could not be checked, because the IERC20Lite token implementation is not supplied and its behavior on transfer is unknown. (source: SkateLend.sol lines 43, 56, 69; token implementation not provided)

UNKNOWN: Whether the treasurer address is a contract or EOA, and whether it could be compromised, could not be checked from the source alone. (source: SkateLend.sol line 28)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
