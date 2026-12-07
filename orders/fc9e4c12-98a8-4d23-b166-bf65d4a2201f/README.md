# ETH Time-Lock Vault

## Overview

This project documents an ETH time-lock vault. Each depositor may withdraw only its own balance, and only after a one-day lock has elapsed for that depositor. A new deposit extends only that depositor's lock. There is no admin withdrawal function. The contract uses a reentrancy guard and follows the checks-effects-interactions pattern.

## What this step delivered

This step wrote README.md plus docs/setup.md and docs/security.md. It explains Sepolia setup conceptually, provides a test matrix, lists limitations, and records unknown implementation details as open questions. It does not deploy any contract, and it does not name any deployed address.

## How to read the documentation

- README.md: project summary and navigation.
- docs/setup.md: conceptual Sepolia setup and test matrix.
- docs/security.md: security model, access limits, and open questions.

## Open questions

- The brief does not state the Solidity compiler version to use.
- The brief does not state whether the one-day lock is measured in seconds or block timestamps.
- The brief does not state the exact name of the vault contract.
- The brief does not state how the contract should be compiled or verified on Sepolia.
- The brief does not state any test framework or tooling.
- The brief does not state whether deposits of zero ETH are allowed or rejected.