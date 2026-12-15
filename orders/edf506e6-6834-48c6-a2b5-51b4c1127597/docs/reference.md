# Reference

## paint

Parameters: x (uint8), y (uint8), colour (uint8).

Return values: none.

Possible custom errors: OffCanvas, BadColour, TooSoon.

Example call: paint(3, 7, 2).

## tile

Parameters: x (uint8), y (uint8).

Return values: the colour index at that tile.

Possible custom errors: OffCanvas.

Example call: tile(3, 7).

## row

Parameters: y (uint8).

Return values: the colour indexes across that row.

Possible custom errors: OffCanvas.

Example call: row(7).

## strokes

Parameters: address.

Return values: the stroke count for that address.

Possible custom errors: none documented.

Example call: strokes(0x1234...).

## lastPaint

Parameters: address.

Return values: the timestamp of that address's most recent paint.

Possible custom errors: none documented.

Example call: lastPaint(0x1234...).

## Painted event

Parameters: caller (address), x (uint8), y (uint8), colour (uint8).

Return values: none.

Possible custom errors: none.

Example call: emitted automatically when paint succeeds.

## Open questions

- What is the deployed contract address on Sepolia?
- What is the deployment block on Sepolia?