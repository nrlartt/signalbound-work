# CloudChamberLog

Foundry project for recording particle track observations from student cloud chamber sessions.

## Build and test

```bash
forge build
forge test
```

## Contract

`src/CloudChamberLog.sol` stores observations recorded by authorized demonstrators.

- The deployer is the lab supervisor and can authorize or remove demonstrators.
- Demonstrators record observations with a nonzero session number, particle type (1 alpha, 2 beta, 3 muon, 4 cosmic shower), track length 1-300 mm, and curvature code -100 to 100.
- Each session accepts at most 50 observations.
- Observations are immutable; the lab supervisor can flag one as a misidentification while keeping it stored.
- Views return total observations, one observation, session observation count, and counts per particle type.
