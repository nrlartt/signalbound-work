# Access-Control & Governance Findings

## findings

OBSERVATION: `initDirector(address _director)` is `external` and assigns `director = _director` without any guard, role check, or initialization flag. (source: supplied source, lines 15-17)
INFERENCE: Any caller can overwrite or initially set the director, enabling director takeover. (source: supplied source, lines 15-17)
OBSERVATION: No function implements a proposed-new-director and acceptance step for director transfer. (source: supplied source, lines 1-60)
INFERENCE: Director transfer cannot be made two-step or consent-based with the current interface. (source: supplied source, lines 1-60)
OBSERVATION: `triggerDroughtHalt()` requires `msg.sender == director` before setting `emergencyHalt = true`. (source: supplied source, lines 46-49)
INFERENCE: Only the current director can trigger the halt, but the halt has no recovery or escape path in the supplied source. (source: supplied source, lines 46-49 and lines 51-60)
OBSERVATION: `distributeDrip()` is `external payable` and has no sender authorization check. (source: supplied source, lines 34-43)
UNKNOWN: Whether unrestricted `distributeDrip()` is intended behavior or a governance defect could not be established from the supplied source alone. (source: supplied source, lines 34-43; no specification or tests supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This note covers only access control, roles, and authorization paths visible in the supplied source. (source: supplied source, lines 1-60)
UNKNOWN: Runtime behavior, deployment state, and any off-chain governance controls could not be checked because no deployment or execution evidence was supplied. (source: supplied source only; no runtime or deployment artifacts supplied)
