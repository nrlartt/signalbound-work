# LayLog

LayLog records which layer last closed which rope, so the walk knows when each rope was last laid. Nothing of value moves.

## Slack rule

A rope is considered slack once more than 6 times its minimum interval has passed since the last close. For a rope that has never been closed, the clock starts at registration time. The `slack(rope)` view returns `true` when `block.timestamp > lastCloseTime + 6 * minHoursBetween`, and `false` otherwise.

## Tests

Run `forge test`. The suite covers adding and closing ropes, duplicate marks, invalid intervals, the too-soon revert with the next eligible timestamp, retired ropes, walker-only retirement, the slack rule after six intervals, unknown ropes, and the first close always being allowed.
