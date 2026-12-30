# CalciteDepthFeeHook

A code-only Uniswap v4 hook. It uses `beforeSwap` to override the dynamic LP fee based on the absolute size of `amountSpecified`:

- up to 1 ether: 0.05% (500)
- above 1 ether and up to 10 ether: 0.20% (2000)
- above 10 ether: 0.75% (7500)

Thresholds and fees are constants, the hook has no administrator, and it keeps no storage. No deployment transaction is sent.
