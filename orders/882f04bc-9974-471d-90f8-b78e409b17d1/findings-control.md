# Control Flow Findings

## findings

OBSERVATION: The contract defines five state-mutating functions (`setBondPrice`, `postBond`, `forfeitBond`, `withdrawBond`, `delegateBond`) and contains no loop constructs. (source: supplied PneumaticVaultBond source, lines 16-50)
OBSERVATION: `postBond` computes `qty = msg.value / bondPrice`, updates `bondsOf[msg.sender]`, `totalBonds`, and `bondedAt[msg.sender]`, then returns with no external call. (source: supplied PneumaticVaultBond source, lines 21-27)
OBSERVATION: `forfeitBond` requires `msg.sender == inspector`, decrements `bondsOf[operator]` and `totalBonds`, then performs external call `payable(inspector).call{value: qty * bondPrice}("")` and requires success. (source: supplied PneumaticVaultBond source, lines 29-35)
OBSERVATION: `withdrawBond` checks the 2-day lock and balance/qty guards, decrements `bondsOf[msg.sender]` and `totalBonds`, then performs external call `payable(msg.sender).call{value: qty * bondPrice}("")` and requires success. (source: supplied PneumaticVaultBond source, lines 37-44)
OBSERVATION: `delegateBond` checks `bondsOf[msg.sender] >= qty`, decrements sender balance and increments recipient balance, makes no external call, and does not update `bondedAt` for either address. (source: supplied PneumaticVaultBond source, lines 46-50)
OBSERVATION: Both external calls use the return boolean with `require(ok, ...)` on failure; the contract uses Solidity 0.8.24 checked arithmetic and contains no `unchecked` blocks. (source: supplied PneumaticVaultBond source, lines 2, 33-34, 42-43)
OBSERVATION: `setBondPrice` updates `bondPrice` after an inspector-only guard and makes no external call. (source: supplied PneumaticVaultBond source, lines 16-19)
INFERENCE: In `forfeitBond` and `withdrawBond`, the observed ordering is state decrement before external call; any reentrant entry during those calls would observe already-decremented balances for the affected account, but this is an ordering observation only. (source: supplied PneumaticVaultBond source, lines 30-34 and 39-43)
INFERENCE: In `delegateBond`, the observed ordering changes balances without touching `bondedAt`, so control flow allows ownership transfer while lock timestamps remain unchanged; consequences outside control-flow ordering are not assessed here. (source: supplied PneumaticVaultBond source, lines 46-50)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: No reviewed runtime proof matches this supplied source, so no executed reentrancy path, rollback path, or cross-function sequence was established. (source: supplied brief evidence policy; no reviewed runtime proof provided; no independent PoC)
UNKNOWN: This note did not assess economic/pricing correctness, lock/delegation bypass consequences, or access-control/custody policy beyond visible call and state ordering. (source: supplied brief step scope; other specialist angles and synthesis not performed in this step)
UNKNOWN: External call recipient behavior (inspector or `msg.sender` fallback/receive logic) was not available for review. (source: supplied PneumaticVaultBond source only; no external contract source provided)
UNKNOWN: No compilation, execution, or deployment was performed. (source: task constraint; source review only)
