# Integration reference

## Functions

### register(name, cone, formulaHash)

Registers a new glaze. Arguments: name (string), cone (integer 1-12), formulaHash (bytes). Returns: the new glaze id. Errors: NotHeadGlazer, BadName, BadCone, EmptyHash. Example call: `register("Celadon", 6, 0xabcd...)`.

### retire(id)

Retires a glaze batch. Arguments: id (integer). Returns: none. Errors: NotHeadGlazer, NoSuchGlaze, AlreadyRetired. Example call: `retire(3)`.

### approveForBeginners(id, allowed)

Sets beginner approval for a glaze. Arguments: id (integer), allowed (boolean). Returns: none. Errors: NotHeadGlazer, NoSuchGlaze. Example call: `approveForBeginners(3, true)`.

## Views

### glazeOf(id)

Arguments: id (integer). Returns: name, cone, formulaHash, approvedForBeginners, retired. Errors: NoSuchGlaze. Example call: `glazeOf(3)`.

### glazeCount()

Arguments: none. Returns: total number of registered glazes including retired ones. Errors: none. Example call: `glazeCount()`.

### activeCount()

Arguments: none. Returns: number of glazes that are not retired. Errors: none. Example call: `activeCount()`.

## Events

### GlazeRegistered

Arguments: id, name, cone, formulaHash. Example log: `GlazeRegistered(1, "Celadon", 6, 0xabcd...)`.

### GlazeRetired

Arguments: id. Example log: `GlazeRetired(3)`.

### BeginnerFlagSet

Arguments: id, allowed. Example log: `BeginnerFlagSet(3, true)`.

## Reconstructing the active glaze list from events

Start with an empty list of active glazes. Scan the contract's events from the starting block. For each `GlazeRegistered` event, add the id to the active list. For each `GlazeRetired` event, remove the id from the active list. `BeginnerFlagSet` does not change the active list. The remaining ids are the active glazes. Look up each id with `glazeOf` to get its details.

Open question: what is the starting block for event scanning?
Open question: what is the deployed contract address?