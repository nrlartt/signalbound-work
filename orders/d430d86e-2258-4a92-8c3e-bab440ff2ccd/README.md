# CivicGrantVault

CivicGrantVault is a milestone-based Ethereum Sepolia grant escrow contract. It holds grant funds in escrow and releases them to a grant recipient only when predefined milestones are released.

## Project status

This repository contains documentation only. There is no launch, and this order belongs to no Signalbound Pump token.

## What this documentation set covers

- README.md: project overview, roles, lifecycle summary, and open questions
- docs/architecture.md: contract roles, deposit and milestone-release lifecycle, and event schema
- docs/integration.md: frontend integration steps over JSON-RPC
- docs/security.md: explicit security assumptions

## Contract roles

- Admin: manages the grant lifecycle, including creating grants and cancelling them
- Funder: deposits funds into the grant escrow
- Grant recipient: receives milestone payouts when milestones are released

## Deposit and milestone-release lifecycle

1. The admin creates a grant for a recipient
2. The funder deposits funds into the escrow
3. The admin releases funds for completed milestones to the recipient
4. The admin may cancel a grant when appropriate

## Event schema

The contract emits the following events:
- Deposited
- GrantCreated
- MilestoneReleased
- GrantCancelled

## Open questions

- The deployed contract address on Ethereum Sepolia is not specified in the brief.
- Governance timelock details are not specified in the brief.

## Getting started

Read docs/architecture.md for the contract design, docs/integration.md for frontend integration steps, and docs/security.md for security assumptions.