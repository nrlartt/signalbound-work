# ReceiverFluxRegistry

ReceiverFluxRegistry is the absorber-panel flux monitoring contract for the Ouarzazate Heliostat Solar Tower. It is written in Solidity 0.8.24 and monitors 16 absorber panels using flux thresholds expressed in kW/m2, with automatic defocus alerts.

## Architecture Overview

The contract sits at the monitoring boundary between panel flux readings and defocus alerting. The brief identifies it as an absorber-panel flux monitoring contract for a 16-panel receiver, with kW/m2 flux thresholds and automatic defocus alerts. Further implementation details, such as storage layout, access control, oracle or sensor input path, and alert delivery mechanism, are not specified in the brief.

## Local Foundry Setup

The brief names Foundry as the local setup context but does not provide setup commands, dependency versions, environment variables, or test commands. Those details are left as open questions rather than invented instructions.

## File Map

The brief does not provide a repository file map. The documentation set delivered here consists of README.md, docs/control-room-guide.md, and docs/contract-api.md. Source file locations, deployment scripts, and test files are not specified.

## Open Questions

- What is the exact repository and source file layout?
- What Foundry commands and environment configuration are required for local setup?
- How are panel readings submitted, validated, and stored?
- How are defocus alerts delivered and acknowledged?
