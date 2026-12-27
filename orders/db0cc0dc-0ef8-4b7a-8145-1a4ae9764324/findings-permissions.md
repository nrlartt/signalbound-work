# Permissions Findings

## findings

OBSERVATION: `transferCoordinator(address nextCoord)` is `external` and assigns `coordinator = nextCoord` without checking `msg.sender`. (source: supplied SpeleoSensorPool source, lines 18-20)
INFERENCE: Any caller can replace the coordinator, so governance authority is not restricted to the current coordinator. (source: supplied SpeleoSensorPool source, lines 18-20)
OBSERVATION: `freezeCavernPool()` requires `msg.sender == coordinator`, then sets `frozen = true`. (source: supplied SpeleoSensorPool source, lines 47-50)
INFERENCE: The coordinator can freeze the pool, and no thaw path is visible in the supplied source. (source: supplied SpeleoSensorPool source, lines 47-50 and 52-60)
OBSERVATION: The constructor sets `coordinator = msg.sender`, and no two-step handover or acceptance function is present. (source: supplied SpeleoSensorPool source, lines 13-15 and 18-20)
INFERENCE: Coordinator replacement is immediate and lacks an acceptance step by the proposed next coordinator. (source: supplied SpeleoSensorPool source, lines 13-15 and 18-20)
OBSERVATION: `depositRangerStake()`, `fundAcousticEpoch()`, and `exitStake()` are external and do not check `msg.sender` against `coordinator`. (source: supplied SpeleoSensorPool source, lines 22-31, 34-44, and 52-60)
INFERENCE: These functions are intentionally permissionless for staking, funding, and withdrawing one's own recorded stake; the source does not show an authorization defect solely from that openness. (source: supplied SpeleoSensorPool source, lines 22-31, 34-44, and 52-60)

## limits

UNKNOWN: Whether an unguarded coordinator takeover can be chained into a harmful freeze or fund-flow outcome is not established from this permissions-only review. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
