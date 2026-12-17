# Registrar checklist

## Issuing a badge to a new member

Call `issue(member, level)`. The level must be between 1 and 4. If the member already has a badge, the contract reverts with `AlreadyMember`.

## Promoting after a mentoring session

Call `promote(member)`. The member must already have a badge, and must not already be at level 4. If the member is not registered, the contract reverts with `NotMember`. If the member is already at level 4, the contract reverts with `MaxLevel`.

## Revoking a badge

Call `revoke(member)`. The member must already have a badge. If the member is not registered, the contract reverts with `NotMember`.

## Errors the registrar may see

`BadLevel` means the level requested is outside the range 1 to 4. `AlreadyMember` means the wallet already holds a badge. `NotMember` means the wallet has no badge. `MaxLevel` means the member is already at level 4 and cannot be promoted further. `NotRegistrar` means the caller is not the registrar.

## Open questions

The brief does not state who the registrar is or how the registrar address is set. The brief does not state what happens to a member's level history after revocation.