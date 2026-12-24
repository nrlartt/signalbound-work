# Contract Reference

## recordCryo

Records a cryostat temperature reading for a dish. The brief does not state the function signature, parameter names, parameter types, return values, visibility, mutability, or access restrictions for recordCryo.

## getLatest

Retrieves the latest cryostat reading for a dish. The brief does not state the function signature, parameter names, parameter types, return values, visibility, mutability, or access restrictions for getLatest.

## checkWarm

Checks whether a dish temperature exceeds the warm threshold. The brief does not state the function signature, parameter names, parameter types, return values, visibility, mutability, or access restrictions for checkWarm.

## setWarmThreshold

Sets the warm alert threshold. The brief does not state the function signature, parameter names, parameter types, return values, visibility, mutability, or access restrictions for setWarmThreshold.

## CryoRecorded Event

The brief names the CryoRecorded event but does not state its event signature, indexed parameters, parameter names, parameter types, or the conditions under which it is emitted.

## Custom Errors

The brief mentions custom errors but does not state their names, signatures, parameter types, or the conditions under which each error is reverted.

## Gas and Security Notes

The brief does not provide gas cost measurements for any function. The brief does not describe the access-control model, ownership pattern, or security considerations beyond the named functions. The brief does not state whether setWarmThreshold is restricted to an owner or authorized role.

## Open Questions

- What is the exact Solidity signature for recordCryo?
- What is the exact Solidity signature for getLatest?
- What is the exact Solidity signature for checkWarm?
- What is the exact Solidity signature for setWarmThreshold?
- What is the event signature and parameter list for CryoRecorded?
- What are the names and signatures of the custom errors?
- What are the gas costs for each function?
- What access control governs setWarmThreshold and other state-changing functions?
- What is the contract address after deployment?