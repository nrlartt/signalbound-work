# Reference

## issue(address skater, uint16 amount, uint40 expiresAt)

### Inputs

- skater: the address receiving the batch.
- amount: the number of lesson credits in the batch.
- expiresAt: the batch expiry as a uint40 timestamp.

### Outputs

None.

### Reverts

- NotCoach if the caller is not the coach.
- ZeroAmount if amount is not greater than 0.
- PastExpiry if expiresAt is not in the future.
- TooManyBatches if the skater already has 20 live batches.

### Behaviour

Adds a batch for the skater. A skater may have at most 20 live batches.

## spend(address skater, uint16 amount)

### Inputs

- skater: the address whose credits are spent.
- amount: the number of lesson credits to spend.

### Outputs

None.

### Reverts

- NotCoach if the caller is not the coach.
- Short(uint16 usable) if the unexpired total is too small.

### Behaviour

Uses unexpired batches earliest expiry first. Ties are broken by earlier-issued first. Expired batches are skipped. A batch whose expiry equals the current time counts as expired.

## usable(address skater)

### Inputs

- skater: the address to query.

### Outputs

The total unexpired lesson credits available to the skater.

## batches(address skater)

### Inputs

- skater: the address to query.

### Outputs

- remaining amounts: the remaining amount of each batch.
- expiry times: the expiry time of each batch.

## nextExpiry(address skater)

### Inputs

- skater: the address to query.

### Outputs

The next expiry time, or 0 when the skater has no batches.