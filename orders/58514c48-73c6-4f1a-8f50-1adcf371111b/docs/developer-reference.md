# Developer Reference

## ABI signatures

- logVent(siteName, mineralClass, depthMeters, tempTenthsC)
- confirmVent(id)
- getVent(id)
- ventTotal()

## Events

- VentLogged — emitted when a vent is logged
- VentConfirmed — emitted when a vent is confirmed

## Revert conditions

- logVent reverts when depthMeters is outside 500-11000 m
- logVent reverts when tempTenthsC is outside 500-4500 tenths of a degree Celsius (50.0-450.0 C)
- confirmVent reverts when called by an address that is not the discoverer

## Sepolia integration notes

Integrate against the Sepolia testnet.

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.
- The brief does not state the full Solidity signatures including parameter and return types.
- The brief does not state the indexed event parameters for VentLogged and VentConfirmed.