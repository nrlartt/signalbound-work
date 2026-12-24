# CryoTelemetryRegistry Documentation

## Architecture Overview

CryoTelemetryRegistry is the Chajnantor Submillimeter Array's Solidity 0.8.24 cryostat monitoring contract. It serves 32 dishes and monitors 4.0 K stage telemetry with warm-threshold alerts. The contract records cryostat temperature readings and exposes functions to read the latest record, check whether a dish is warm, and set the warm threshold.

## Quickstart Workflow

1. Deploy the CryoTelemetryRegistry contract using Solidity 0.8.24.
2. Call recordCryo to submit a cryostat temperature reading for a dish.
3. Call getLatest to retrieve the most recent reading for a dish.
4. Call checkWarm to determine whether a dish exceeds the warm threshold.
5. Call setWarmThreshold to adjust the warm alert threshold (access-controlled).

## Repository Map

- README.md — architecture overview, quickstart workflow, and repository map.
- docs/technician-handbook.md — plain-language guide for high-altitude observatory technicians covering normal 4 K readings, warm-alert escalation, vacuum thresholds, and shift-handover checklists.
- docs/contract-reference.md — exact ABI-level reference for recordCryo, getLatest, checkWarmThreshold, setWarmThreshold, CryoRecorded event, custom errors, and gas/security notes.

## Open Questions

- The brief does not state the contract deployment address.
- The brief does not state the constructor parameters or initialization values.
- The brief does not state the owner or access-control address.
- The brief does not state the initial warm threshold value.
- The brief does not state the vacuum threshold values.
- The brief does not state gas cost measurements for any function.
- The brief does not provide the Solidity source code, so exact function signatures, event definitions, and custom error definitions cannot be verified from source.