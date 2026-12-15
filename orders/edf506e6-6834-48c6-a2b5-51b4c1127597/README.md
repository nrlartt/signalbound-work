# TileCommons Shared Canvas

TileCommons is a shared canvas contract: a 16 x 16 grid with eight colours, where each address may paint one stroke per 60 seconds. The contract exposes paint, tile, row, strokes and lastPaint, and emits a Painted event.

## Pages

- docs/quickstart.md — connect a Sepolia wallet, paint a tile, and read it back.
- docs/reference.md — function and event reference with parameters, return values, custom errors and example calls.
- docs/indexing.md — rebuild the canvas from Painted events and handle repeated paints of the same tile.

## Open questions

- What is the deployed contract address on Sepolia?
- What is the deployment block on Sepolia?