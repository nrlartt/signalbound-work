# BurstGuardFeeHook

Uniswap v4 hook implementing beforeInitialize and beforeSwap with dynamic LP fee override. Rejects pools without dynamic fee flag; applies 5000 pips burst fee within 12s of last swap, else 2000 pips base fee.
