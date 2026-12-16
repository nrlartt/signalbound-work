# Architecture

## Contract roles

### Admin

The admin manages the grant lifecycle. Responsibilities include creating grants for recipients and cancelling grants when necessary.

### Funder

The funder deposits funds into the grant escrow. Deposits increase the escrow balance available for milestone releases.

### Grant recipient

The grant recipient is the party entitled to receive milestone payouts when the admin releases funds for completed milestones.

## Deposit and milestone-release lifecycle

### Grant creation

The admin creates a grant, specifying the grant recipient and the milestones associated with the grant.

### Deposit

The funder deposits funds into the escrow. The contract records the deposit and emits a Deposited event.

### Milestone release

When a milestone is complete, the admin releases the funds for that milestone to the grant recipient. The contract emits a MilestoneReleased event.

### Grant cancellation

The admin may cancel a grant. The contract emits a GrantCancelled event.

## Event schema

### Deposited

Emitted when funds are deposited into the escrow.

### GrantCreated

Emitted when the admin creates a new grant.

### MilestoneReleased

Emitted when the admin releases funds for a completed milestone to the grant recipient.

### GrantCancelled

Emitted when the admin cancels a grant.

## Open questions

- The deployed contract address on Ethereum Sepolia is not specified in the brief.
- Governance timelock details are not specified in the brief.