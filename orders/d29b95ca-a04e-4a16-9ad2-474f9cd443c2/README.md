# GuildPoolGate

Uniswap v4 hook for Copperkiln Ceramic Guild pools.

- Hook address: pending Sepolia deployment
- CREATE2 salt: pending deployment
- Enabled permission flag: `beforeInitialize` = `8192` (1 << 13)
- Deployment transaction hash: pending Sepolia deployment

The hook permits pool initialization only when the pool fee is at most 10000 (1%),
records every approved pool, and holds no tokens and has no owner.

## Tests

Run with `forge test`.

- `testBeforeInitializeAcceptsFeeAtCap` — fee 3000 succeeds and stores metadata
- `testBeforeInitializeRejectsFeeAboveCap` — fee 20000 reverts `FeeTooHigh`
- `testGetHookPermissionsOnlyBeforeInitialize` — only `beforeInitialize` is enabled
