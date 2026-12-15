# Indexing

Rebuild the full canvas from Painted events.

## Rebuild procedure

1. Query Painted events from the deployment block to the latest block, in block order.
2. Start with an empty 16 x 16 canvas.
3. For each event, in order, set the tile at (x, y) to the colour index in the event.
4. After processing all events, the canvas reflects the final colour of every painted tile.

## Repeated paints of the same tile

If the same tile is painted more than once, each Painted event overwrites the previous colour for that tile. The final colour is the colour from the last Painted event for that tile in block order.

## Colour indexes

| Index | Suggested hex |
|-------|---------------|
| 0 | #000000 |
| 1 | #FF0000 |
| 2 | #00FF00 |
| 3 | #0000FF |
| 4 | #FFFF00 |
| 5 | #FF00FF |
| 6 | #00FFFF |
| 7 | #FFFFFF |

## Open questions

- What is the deployed contract address on Sepolia?
- What is the deployment block on Sepolia?