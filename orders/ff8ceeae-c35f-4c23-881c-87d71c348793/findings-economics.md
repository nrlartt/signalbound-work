# findings-economics.md

## findings

OBSERVATION: Approve never checks approved[id][msg.sender], so one warden reaching the threshold alone is possible even if previously removed; approvals by a warden later removed still count toward the threshold (source: CableVault.sol line 55-60)

OBSERVATION: readyAt set only when approvals equal the threshold exactly; if a proposal skips past the threshold or meets a lowered threshold, readyAt remains 0 and the proposal runs immediately after block.timestamp check (source: CableVault.sol line 58-60)

OBSERVATION: execute never checks executed, so a proposal can run again and again; arbitrary call to any target with any data; a reverting call blocks nothing else (source: CableVault.sol line 71-77)

OBSERVATION: setThreshold callable by any single warden, to 0 or above the warden count; constructor accepts a zero threshold (source: CableVault.sol line 111-115)

OBSERVATION: removeWarden leaves the address in the wardens array; only isWarden[who] is set to false, so the person remains in wardens list and can still approve (source: CableVault.sol line 106-108)

OBSERVATION: constructor does not check for duplicate wardens in initial array; duplicate entries are allowed and each counts toward wardenCount and approvals (source: CableVault.sol line 35-42)

OBSERVATION: execute allows value larger than contract balance; (bool ok, ) = p.to.call{value: p.value}(p.data) will revert if p.value exceeds available balance, but no guard prevents setting p.value > balance in proposal (source: CableVault.sol line 74-76)

OBSERVATION: proposals for the vault's own address calling addWarden can be executed; execute has no restriction on p.to being address(this) (source: CableVault.sol line 71-77)

OBSERVATION: public deposits and withdrawals of one's own balance do not imply missing authorization; propose requires isWarden[msg.sender] but anyone can call propose with sufficient approvals from wardens (source: CableVault.sol line 43-53)

OBSERVATION: approvals after execution still count; p.approvals incremented each call to approve, and execute does not reset approvals, so repeated approvals can re-trigger if threshold is lowered (source: CableVault.sol line 55-60, 71-77)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
