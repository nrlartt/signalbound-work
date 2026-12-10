# Errors

## NotCoach

### Cause

The caller of issue or spend is not the coach. Only the deployer, who is the coach, may call these functions.

### Client response

Check that the signing address is the coach address before submitting the transaction. Do not retry with the same signer.

## ZeroAmount

### Cause

issue was called with an amount of 0 or less. The brief requires amount to be greater than 0.

### Client response

Supply a positive uint16 amount before retrying.

## PastExpiry

### Cause

issue was called with an expiresAt that is not in the future.

### Client response

Supply a future expiry timestamp.

## TooManyBatches

### Cause

The skater already has 20 live batches, so issue cannot add another.

### Client response

Wait for existing batches to be spent or expire before issuing more for that skater.

## Short(uint16 usable)

### Cause

spend was called with an amount larger than the skater's total unexpired credits. The error carries the usable total.

### Client response

Reduce the requested amount to no more than the usable value carried by the error, or wait for new credits to be issued.