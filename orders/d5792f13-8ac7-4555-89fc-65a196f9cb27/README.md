# ForecastBook Oracle

A forecast-scoring oracle. Any address may submit one forecast per match before the match is resolved. Only the resolver (set at construction) may resolve a match, and only once.

## Trust boundary

- **Writer:** any address may call `submit` for an unresolved match.
- **Resolver:** only the constructor-supplied resolver address may call `resolve`, exactly once.
- **Stale values:** `brierOf` reverts with `NotResolved()` before a match is resolved, so readers never score an unresolved match.

## Error precedence

`submit` checks whether the match is already resolved before checking the probability bounds, so a post-resolution submit with an out-of-range probability reverts `Resolved()` rather than `BadProbability()`.

## Brier score

The Brier score for a forecast is:

```
(homeWinBps - outcome * 10000)^2
```

where `outcome` is `1` if the home team won and `0` otherwise. `homeWinBps` is expressed in basis points (0 to 10000). The result is in basis-points-squared. All arithmetic is unsigned: the absolute difference is computed before squaring, so the worst-case forecast (0 bps with the home team winning) correctly yields 100000000.

## Example values

| homeWinBps | homeWon | outcome | score |
|------------|---------|---------|-------|
| 7000       | true    | 1       | 9000000 |
| 2500       | false   | 0       | 6250000 |
| 10000      | true    | 1       | 0 |
| 0          | true    | 1       | 100000000 |

## Errors

- `BadProbability()` — forecast probability exceeds 10000 bps
- `AlreadySubmitted()` — a second forecast for the same match from the same address
- `Resolved()` — match already resolved or submitting after resolution
- `NotResolver()` — caller is not the resolver
- `NotResolved()` — querying a score before resolution
- `NoForecast()` — querying a score for an address that did not submit

## Forecast privacy

Forecast data is not exposed by any public getter. Scores are only available through `brierOf` after a match has been resolved.
