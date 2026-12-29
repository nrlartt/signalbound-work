# FourSixSplitHook

Uniswap v4 dynamic-fee hook inspired by Dujiangyan's 4:6 flow split. Solidity 0.8.24, Foundry.

Per-pool decaying imbalance accumulator. Each swap adds signed notional; accumulator halves every N blocks (N fixed at construction). beforeSwap charges 0.60% when a swap deepens imbalance, 0.40% when it corrects, 0.50% inside dead band.

Code and tests only; no deployment.
