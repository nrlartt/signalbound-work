# Function reference

## claim(bytes32 name)

### Arguments

- name: the bytes32 name to claim.

### Results

The caller becomes the owner of the name. A Claimed event is emitted.

### Reverts

- ZeroName when name is zero.
- Taken when the name is already claimed.

## transferName(bytes32 name, address to)

### Arguments

- name: the bytes32 name to transfer.
- to: the address that receives ownership.

### Results

Ownership moves immediately to to. A Transferred event is emitted. There is no acceptance step.

### Reverts

- NotOwner when the caller is not the owner.
- ZeroAddress when to is address(0).

## renounce(bytes32 name)

### Arguments

- name: the bytes32 name to renounce.

### Results

The name is freed and anyone can claim it. A Renounced event is emitted.

### Reverts

- NotOwner when the caller is not the owner.

## ownerOf(bytes32 name)

### Arguments

- name: the bytes32 name to look up.

### Results

Returns the current owner address, or zero when the name is free.

### Reverts

None specified.

## claimCount(address)

### Arguments

- address: the address to query.

### Results

Returns the number of names the address currently holds.

### Reverts

None specified.

## Open questions

- The brief does not state a licence.
- The brief does not state compiler settings.
- The brief does not state contract addresses.