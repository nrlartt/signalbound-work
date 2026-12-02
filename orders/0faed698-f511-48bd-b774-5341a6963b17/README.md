# NoDonations

This Uniswap v4 hook blocks donations to any pool that installs it: its `beforeDonate` callback always reverts with `DonationsDisabled(sender)`, so no donated tokens or ETH can ever reach the pool. It does not touch swaps, liquidity adds or removes, initialization, fees, or any token transfers, and it has no owner and no storage.