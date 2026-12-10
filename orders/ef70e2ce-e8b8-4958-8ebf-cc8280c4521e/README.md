# CoachVesting

CoachVesting records lesson-point grants for rink coaches. Points are internal accounting units; the contract does not move ETH or tokens. The deployer is the administrator. Each coach can receive one grant, and can claim vested points into a cumulative claimed balance.

## Cliff and linear vesting

A grant vests linearly from `start` through `start + duration`, but nothing is vested before `start + cliff`. At the cliff, the contract applies the ordinary linear formula using the elapsed time since `start`. This can create a jump at the cliff.

For example, a grant of 120 points starts at day 0, has a 30-day cliff, and a 120-day duration. At day 29, vested points are 0. At day 30, the linear calculation gives `120 * 30 / 120 = 30` points, so vesting jumps from 0 to 30. At day 60, 60 points are vested; at day 120, all 120 points are vested.

## Claims and revocation

`claim()` credits the caller with the currently vested amount minus points already claimed. Repeated claims only credit newly vested points.

The administrator can revoke a grant once. Revocation freezes vesting at the amount vested at that moment. The coach can still claim that frozen, unclaimed amount, while any points that would have vested later are no longer eligible. Revocation does not erase points the coach already claimed.
