# FeedTally function reference

This page lists every function with its arguments, results and reverts.

## setCap

- Arguments: `uint16 bird`, `uint32 gramsPerDay`
- Result: none
- Reverts: `NotOwner` if the caller is not the owner
- Behaviour: sets the daily cap in grams for the given bird and emits `CapSet`

## feed

- Arguments: `uint16 bird`, `uint32 grams`
- Result: none
- Reverts:
  - `ZeroGrams` when `grams` is 0
  - `NoCap` when the bird's cap is 0
  - `CapExceeded(uint32 remaining)` when the day's total would pass the cap; `remaining` is the grams left before this feed
- Behaviour: records the grams for the bird on the current UTC day and emits `Fed`

## fedOn

- Arguments: `uint16 bird`, `uint32 day`
- Result: grams recorded for the bird on that day
- Reverts: none
- Behaviour: view; reads stored grams for a bird and day

## fedToday

- Arguments: `uint16 bird`
- Result: grams recorded for the bird today
- Reverts: none
- Behaviour: view; today is `block.timestamp / 86400`

## remainingToday

- Arguments: `uint16 bird`
- Result: grams remaining under the cap today
- Reverts: none
- Behaviour: view; cap minus today's total

## transferOwnership

- Arguments: `address next`
- Result: none
- Reverts: `NotOwner` if the caller is not the owner
- Behaviour: sets `pendingOwner` to `next` and emits `OwnershipTransferStarted`; the old owner stays in control until `acceptOwnership` is called

## acceptOwnership

- Arguments: none
- Result: none
- Reverts: `NotPending` if the caller is not the pending owner
- Behaviour: completes the ownership change and emits `OwnershipTransferred`

## Constructor

- Arguments: none
- Result: none
- Reverts: none
- Behaviour: deploys with the deployer as owner; takes no arguments

## Payable

Nothing is payable.