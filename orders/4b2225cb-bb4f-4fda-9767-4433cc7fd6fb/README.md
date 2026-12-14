# ChoreChart

A tiny on-chain points chart for household chores, written in Solidity 0.8.24 with a Foundry test suite. No ETH and no tokens are involved.

## Roles

The deployer is the **parent**. Only the parent can add children, add chores, approve or reject claims, and spend points. Children can claim that they completed a chore.

## One week with two kids

Day 1: The parent deploys ChoreChart and adds two children, Alice and Bob.

Day 2: The parent adds chores: "Dishes" (10 points), "Laundry" (15 points), "Take out trash" (5 points).

Day 3: Alice claims "Dishes". The parent approves it, and Alice now has 10 points.

Day 4: Bob claims "Take out trash". The parent approves it, and Bob has 5 points.

Day 5: Alice claims "Dishes" again, but the contract blocks a second open claim for the same child and chore.

Day 6: Bob claims "Laundry". The parent rejects it because the laundry was not folded. Bob keeps 5 points.

Day 7: Alice spends 4 points on ice cream. She has 6 points left. Bob still has 5 points.

## Tests

Run `forge test`. The suite covers adding children, duplicate children, chore point bounds, claiming, strangers claiming, double claims, approvals, rejections, deciding twice, spending, overspending, and parent-only access.
