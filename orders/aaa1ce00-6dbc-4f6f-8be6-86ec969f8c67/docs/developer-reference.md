# Developer Reference

This reference covers the CaliberLedger ABI function signatures, events, revert conditions, and Sepolia integration notes.

## ABI function signatures

- registerPiece(string model, string escapement, uint256 jewelCount)
- certifyRegulated(uint256 serial)
- getPiece(uint256 serial)
- pieceCount()

## Events

- PieceRegistered
- PieceRegulated

## Revert conditions

- registerPiece reverts when the jewel count is outside the range 1 to 60.
- certifyRegulated reverts when called by an address that is not the recorded horologist of the piece.

## Sepolia integration notes

The contract is intended for integration on Sepolia.

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.
- The brief does not state the exact event signatures or indexed parameters for PieceRegistered and PieceRegulated.
- The brief does not state the full revert reason strings.
- The brief does not state the RPC endpoint or chain ID to use for Sepolia integration.