# NorthStarOracle

A small Foundry oracle project with three clean components:

- `src/PriceStore.sol`: storage contract holding the latest `uint256` price (18 decimals), `updatedAt`, `roundId`, and a bounded heartbeat `maxAge` (`60..86400` seconds). Only the configured writer can update state. `readFreshPrice()` reverts with `StalePrice(updatedAt, maxAge)` when the value is missing or stale.
- `src/PriceWriter.sol`: authorized writer contract. The owner manages a reporter whitelist; whitelisted reporters can submit non-zero observations. Submissions are rejected when the single-step deviation is greater than 20% from the last stored price.
- `src/PriceReader.sol`: read helper library exposing `readFreshPrice(PriceStore store)` which returns the fresh price or reverts with `StalePrice(updatedAt, maxAge)`.

## Trust boundary

- **Who may write:** `PriceStore` accepts writes only from the `writer` address passed to its constructor. `PriceWriter` enforces the business rules (owner-managed reporters, non-zero price, max 20% deviation) before writing.
- **Staleness rule:** any read through `PriceStore.readFreshPrice()` or `PriceReader.readFreshPrice()` reverts with `StalePrice(updatedAt, maxAge)` when `block.timestamp - updatedAt > maxAge`. An unset feed (`updatedAt == 0`) is treated as stale.
- **Writer failure:** if the writer stops submitting, reads do not return a silent stale value; they revert until a fresh observation is written.

## Project layout

- `foundry.toml` - Foundry configuration
- `src/PriceStore.sol` - price storage and freshness guard
- `src/PriceWriter.sol` - reporter whitelist and observation validation
- `src/PriceReader.sol` - fresh-read library
- `test/PriceOracle.t.sol` - Foundry unit tests

## Tests

The test suite covers fresh reads, stale reverts, the exact max-age edge, unset feed behavior, 20% deviation bounds, zero-price rejection, reporter/owner access control, unauthorized direct store writes, and `PriceReader` fresh/stale behavior. A mock writer is used to prove the writer is a constructor argument.

Run:

```sh
forge build
forge test
```
