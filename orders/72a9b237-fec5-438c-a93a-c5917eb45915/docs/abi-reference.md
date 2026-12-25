# ABI Reference

This page references the public ABI surface named in the paid brief for WellheadPressureLedger. Exact signatures, parameter types, return types, and event or error definitions are not provided in the brief and are therefore listed as open questions.

## logPressure

`logPressure` is named as part of the ABI. Its exact signature, parameters, access control, and validation rules are not specified in the paid brief.

Open question: What is the exact `logPressure` function signature and behavior?

## latestSample

`latestSample` is named as part of the ABI. Its exact signature, return type, and sample fields are not specified in the paid brief.

Open question: What is the exact `latestSample` function signature and returned data structure?

## needsRelief

`needsRelief` is named as part of the ABI. Its exact signature, inputs, and boolean or status return semantics are not specified in the paid brief.

Open question: What is the exact `needsRelief` function signature and return meaning?

## updateOverpressureLimit

`updateOverpressureLimit` is named as part of the ABI. Its exact signature, authorization, and limit semantics are not specified in the paid brief.

Open question: What is the exact `updateOverpressureLimit` function signature and access control?

## WellSampled event

`WellSampled` is named as an event. Its exact parameters, indexed fields, and emission conditions are not specified in the paid brief.

Open question: What is the exact `WellSampled` event signature and when is it emitted?

## Custom errors

Custom errors are part of the contract scope, but their names, selectors, and triggering conditions are not specified in the paid brief.

Open question: What custom errors does the contract define and when is each reverted?

## Gas and security considerations

The contract uses Solidity 0.8.24, which includes built-in arithmetic overflow and underflow checks. Beyond that, gas costs, optimization choices, reentrancy protections, access-control model, and audit status are not specified in the paid brief.

Open question: What are the exact gas, security, and access-control guarantees of the contract?
