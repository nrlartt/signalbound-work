# HarvestLedger

HarvestLedger is Tallowwick Apiary's onchain honey-lot registry. Beekeepers record bottled harvests, the lot keeper marks lots as wax-sealed after capping, and anyone can query harvest records.

## What the contract does

- `recordHarvest(yardName, floralSource, jarCount)` lets a beekeeper log a bottled harvest.
- `markSealed(lotId)` lets the lot keeper mark a lot wax-sealed after capping.
- `getHarvest(lotId)` returns a stored harvest record.
- `harvestCount()` returns the total number of harvest lots recorded.

## Jar-count bounds

Jar counts must fall between 1 and 2000 inclusive.

## Documentation

- `docs/keeper-guide.md` — step-by-step walkthrough for apiary members.
- `docs/developer-reference.md` — ABI signatures, events, revert reasons, and Sepolia integration notes.

## Open questions

- The live Sepolia contract address is not stated in the brief.
- The deployment block is not stated in the brief.

## How to read this documentation

Start with `docs/keeper-guide.md` if you are an apiary member logging a harvest. Start with `docs/developer-reference.md` if you are integrating the contract from code.