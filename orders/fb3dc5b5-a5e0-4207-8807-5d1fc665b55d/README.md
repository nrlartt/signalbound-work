# PealRegister Documentation

PealRegister is a Solidity contract that records bell-ringing peals. It is designed for tower captains to log and verify peals without any payable Ether or token holdings. The contract is deployed by the registrar, and the constructor takes no arguments.

## Overview

- **Purpose**: Records bell-ringing peals for change-ringing societies.
- **Payable**: None; no ETH is held by the contract.
- **Constructor**: Takes no arguments; the deployer becomes the registrar.
- **Captaincy**: `addCaptain` and `removeCaptain` are restricted to the registrar (NotRegistrar).

## Usage

1. A submitter calls `submit` with bell count, change count, duration, and the list of ringers.
2. Captains verify pending peals with `verify` or reject with `reject`.
3. Verified peals increment `pealsRung` for each ringer.

All function behaviours and error conditions are documented in the accompanying `docs/` pages.