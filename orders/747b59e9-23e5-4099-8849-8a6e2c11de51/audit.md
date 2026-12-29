# Audit: VavRestorationPledge

## Scope
OBSERVATION: Reviewed only the supplied Solidity source for contract `VavRestorationPledge` (pragma 0.8.24); no other files, tests, deployment artifacts, or ABI were provided. (source: supplied brief and VavRestorationPledge.sol, lines 1-58)
UNKNOWN: No compilation, deployment, execution, symbolic analysis, or independent proof was performed. (source: task constraints; no runtime evidence available)

## Findings (worst first)

### Finding 1 - Unrestricted lead takeover (Critical)
OBSERVATION: `nominate(uint256 c, address next)` sets `nominee[c]` when `msg.sender == campaigns[c].lead` or when `nominee[c] == address(0)`, and `acceptLead` sets `campaigns[c].lead = msg.sender` when `msg.sender == nominee[c]`. (source: VavRestorationPledge.sol, lines 24-32)
INFERENCE: Any external account can nominate itself and become lead for a campaign whose nominee is unset, giving that account control over `collect` and `adjustCut` for that campaign. (source: VavRestorationPledge.sol, lines 24-32, 34-41, 53-56)
UNKNOWN: Whether open nomination is intended by the campaign design is not established. (source: supplied brief; no specification beyond source)

### Finding 2 - Global arbitrary fee can block collection (High)
OBSERVATION: `adjustCut(uint256 c, uint256 bps)` allows the campaign lead to set global `cutBps` to any `bps` value with no upper bound or per-campaign scope. (source: VavRestorationPledge.sol, lines 53-56)
OBSERVATION: `collect` computes `cut = (k.raised / 10000) * cutBps` and transfers `k.raised - cut` to `k.lead`. (source: VavRestorationPledge.sol, lines 34-41)
INFERENCE: A sufficiently large `cutBps` makes `cut` exceed `k.raised`, causing the Solidity 0.8 checked subtraction in `k.raised - cut` to revert and preventing `collect` from completing; the global value also affects other campaigns. (source: VavRestorationPledge.sol, lines 7, 34-41, 53-56)
UNKNOWN: Whether any off-chain or governance control limits `bps` is not established. (source: supplied source only)

### Finding 3 - Fee cut retained with no withdrawal path (High)
OBSERVATION: `collect` transfers only `k.raised - cut` to `k.lead`, sets `k.closed = true`, and the contract contains no function that transfers or accounts for the retained `cut`. (source: VavRestorationPledge.sol, lines 34-41, full contract lines 1-58)
INFERENCE: The cut portion can remain in the contract balance with no source-visible withdrawal path, which may leave those ETH unavailable to users or leads. (source: VavRestorationPledge.sol, lines 34-41; no withdrawal function in lines 1-58)
UNKNOWN: Whether another contract or operational process is intended to recover retained fees is not established. (source: supplied source only)

### Finding 4 - Collection state/finalization ordering is unsafe to assume (Medium)
OBSERVATION: `collect` checks `msg.sender == k.lead && k.raised >= k.goal`, performs an external `call` to `k.lead`, then sets `k.closed = true`; it does not require `!k.closed` and does not reduce `k.raised`. (source: VavRestorationPledge.sol, lines 34-41)
OBSERVATION: `reclaim` is separately gated by `block.timestamp >= k.endsAt && k.raised < k.goal` and subtracts `amt` from `k.raised`. (source: VavRestorationPledge.sol, lines 43-51)
INFERENCE: The missing closed/raised-reset guard and call-before-finalization ordering create a source-level correctness risk around repeated or reentrant collection paths, but the reachable outcome depends on runtime conditions not evidenced here. (source: VavRestorationPledge.sol, lines 34-51)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### Finding 5 - Pledges accepted after collection (Low)
OBSERVATION: `back` requires only `block.timestamp < k.endsAt` and does not check `k.closed` or campaign funding state. (source: VavRestorationPledge.sol, lines 17-22)
OBSERVATION: `collect` sets `k.closed = true` but leaves `k.raised` unchanged. (source: VavRestorationPledge.sol, lines 34-41)
INFERENCE: Pledges can be recorded after a successful collection while before `endsAt`, creating funds/accounting that the shown functions do not clearly settle. (source: VavRestorationPledge.sol, lines 17-22, 34-51)
UNKNOWN: Whether post-collection pledges are intended product behavior is not established. (source: supplied brief; no lifecycle specification)

## What could not be checked
UNKNOWN: No reviewed runtime proof matches the supplied source. (source: supplied evidence policy)
UNKNOWN: Compiler output, deployment parameters, actual EVM execution, gas behavior, and interactions with external contracts or malicious receivers were not inspected. (source: supplied source only; no artifacts provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
