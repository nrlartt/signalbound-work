# RehearsalHours

Uniswap v4 hook that only permits swaps during a daily UTC window.

## Live deployment

- Hook name: RehearsalHours
- Window: 09:00 to 17:00 UTC
- Hook address: not deployed yet
- Sepolia deployment transaction hash: not deployed yet

This step builds the hook and its Foundry tests only. Deployment to Ethereum Sepolia and recording the live hook address and transaction hash are part of a later step.

## Tests

Run with:

```bash
forge test
```

The suite verifies that swaps pass at 09:00 and 16:59, revert at 17:00 and 08:59 for a 9→17 window; pass at 23:30 and 05:59, revert at 06:00 and 21:59 for a 22→6 window; and that the hook declares `beforeSwap` only.
