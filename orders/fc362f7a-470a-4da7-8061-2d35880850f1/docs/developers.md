# Developer reference

## issue(member, level)

Parameters: `member` is the wallet address, `level` is a number from 1 to 4. Returns nothing. Errors: `BadLevel` if the level is outside 1-4, `AlreadyMember` if the wallet already has a badge, `NotRegistrar` if the caller is not the registrar. Example call: `issue(0x1234..., 1)`.

## promote(member)

Parameters: `member` is the wallet address. Returns nothing. Errors: `NotMember` if the wallet has no badge, `MaxLevel` if the member is already at level 4, `NotRegistrar` if the caller is not the registrar. Example call: `promote(0x1234...)`.

## revoke(member)

Parameters: `member` is the wallet address. Returns nothing. Errors: `NotMember` if the wallet has no badge, `NotRegistrar` if the caller is not the registrar. Example call: `revoke(0x1234...)`.

## levelOf(member)

Parameters: `member` is the wallet address. Returns the membership level as a number from 1 to 4. Example call: `levelOf(0x1234...)`.

## memberCount

Parameters: none. Returns the total number of members. Example call: `memberCount()`.

## countAtLevel(level)

Parameters: `level` is a number from 1 to 4. Returns the number of members at that level. Example call: `countAtLevel(2)`.

## Issued

Parameters: `member` and `level`. Emitted when a badge is issued. Example log: `Issued(0x1234..., 1)`.

## Promoted

Parameters: `member` and `level`. Emitted when a member is promoted. Example log: `Promoted(0x1234..., 2)`.

## Revoked

Parameters: `member`. Emitted when a badge is revoked. Example log: `Revoked(0x1234...)`.

## Rebuilding the full member list from events

Process every `Issued` event to add the member to the list, every `Promoted` event to update the member's level, and every `Revoked` event to remove the member. The brief does not state the starting block or contract address, so those are open questions.