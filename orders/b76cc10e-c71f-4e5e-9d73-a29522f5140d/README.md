# LessonCredits

## Overview

LessonCredits gives skaters lesson credits in batches that expire. A lesson always uses the batch that expires soonest. The contract holds no ETH, nothing is payable, and the constructor takes no arguments. The deployer is the coach.

## Files

- docs/reference.md describes each function with inputs, outputs and reverts.
- docs/errors.md lists each error with its cause and the right client response.
- docs/events.md explains how a client listens, including filtering Issued by skater.
- docs/skater-guide.md is written for a skater and covers reading usable and nextExpiry, batch ordering, expired credits and what Short means.

## Code samples

Code samples use ethers v6. They construct a provider with `new ethers.JsonRpcProvider(process.env.RPC_URL)` and a contract with `new ethers.Contract(address, abi, provider)`. No mainnet endpoints are used and no invented classes appear.

## Not specified

Licence, compiler settings and addresses are not specified.