# Contract Interface

## Overview

OzoneColumnRegistry is a Solidity 0.8.24 contract for Dobson-unit telemetry. Its documented interface includes recordSounding, latestSounding, isDepleted, updateDepletionFloor, and the SoundingRecorded event, along with custom errors and gas/security notes.

## recordSounding

recordSounding is the write entry point for a sounding. The brief does not provide its parameter list, return value, access control, or validation rules, so the exact signature and behavior are open questions.

## latestSounding

latestSounding is the read entry point for the most recent sounding. The brief does not provide its parameters, return type, or whether it is sector-specific, so those details are open questions.

## isDepleted

isDepleted reports depletion status. The brief does not provide its inputs, return type, or comparison logic, so those details are open questions.

## updateDepletionFloor

updateDepletionFloor updates the depletion floor. The brief does not provide its parameters, authorization requirements, or effects, so those details are open questions.

## SoundingRecorded Event

The SoundingRecorded event is part of the documented interface. The brief does not provide its indexed fields or payload, so the exact event signature is an open question.

## Custom Errors

Custom errors are part of the documented interface. The brief does not name them or define their parameters, so their exact definitions are open questions.

## Gas and Security Notes

The brief does not provide gas estimates, optimization notes, reentrancy considerations, access-control roles, or audit findings. Any gas or security claim beyond the stated Solidity 0.8.24 version and documented function names would be unsupported.

## Open Questions

- What are the exact signatures and parameters for recordSounding, latestSounding, isDepleted, and updateDepletionFloor?
- What is the exact SoundingRecorded event signature?
- What custom errors are defined and when are they thrown?
- What are the gas costs and security controls for each function?