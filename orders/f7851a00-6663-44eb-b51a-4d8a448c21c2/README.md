# StrandBank Documentation

StrandBank is a Solidity smart contract for filing and referencing coil identifiers. It accepts a coil hash, a lay type, and a fathom count, and allows note-taking on filed coils. This document set introduces the interface, error conditions, events, and layer conventions for developers building on or integrating with the contract.

## Overview

The contract stores coils identified by a `bytes32` hash, a lay classification, and a fathom depth. Filing a coil allocates an identifier beginning at 1. Notes can be added to existing coils, and the total count of filed coils is queryable. The design is minimal: there is no owner, no constructor, and no payable entry points.

## Files

This documentation set consists of the following files:

- `README.md` – introduction and file list
- `docs/reference.md` – function signatures, arguments, results, and revert cases
- `docs/errors.md` – revert conditions and when they trigger
- `docs/events.md` – event emission and how a client subscribes
- `docs/layer-guide.md` – lay kinds, fathom semantics, and keccak256 coil-label hashing

## Quick Start

To interact with StrandBank, a client must provide a non-zero `coilHash`, a valid `lay` value (1–4), and a `fathoms` value between 3 and 180 inclusive. Notes are added via `note(uint256 n)`, which emits `Noted` and reverts if the coil identifier is missing.