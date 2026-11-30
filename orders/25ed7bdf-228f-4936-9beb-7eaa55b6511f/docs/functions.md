# ThreadLot functions

## register(bytes6 colourHex, uint16 metres, uint8 ply)

Registers a new lot and returns a lot number starting at 1.

### Parameters

- colourHex: a six-byte colour value. Must be non-zero, otherwise the call fails with NoColour.
- metres: the length in metres. Must be in the range 1 to 2000 inclusive, otherwise the call fails with BadLength.
- ply: the ply count. Must be in the range 2 to 12 inclusive, otherwise the call fails with BadPly.

### Returns

A lot number, starting at 1 for the first registered lot.

### Failure cases

- NoColour when colourHex is zero.
- BadLength when metres is below 1 or above 2000.
- BadPly when ply is below 2 or above 12.

## retire(uint256 lot)

Retires a lot.

### Parameters

- lot: the lot number to retire.

### Preconditions

- Only the registrant of that lot may call this function; otherwise it fails with NotRegistrant.
- The lot must not already be retired; otherwise it fails with AlreadyRetired.

### Returns

No return value is specified.

### Failure cases

- NotRegistrant when the caller is not the registrant.
- AlreadyRetired when the lot is already retired.
- UnknownLot when the lot does not exist.

## lotInfo(uint256 lot)

Returns information about a lot.

### Parameters

- lot: the lot number to look up.

### Returns

- registrant: the address that registered the lot.
- time: the time the lot was registered.
- colourHex: the colour registered as bytes6.
- metres: the length in metres.
- ply: the ply count.
- retired: whether the lot has been retired.

### Failure cases

- UnknownLot when the lot does not exist.

## lotCount()

Returns the number of lots.

### Parameters

None.

### Returns

The lot count. The brief does not state whether this counts only active lots or all lots ever registered.

### Failure cases

None specified.

## Open questions

- The brief does not state the unit or type of the time returned by lotInfo.
- The brief does not state whether lotCount includes retired lots.
- The brief does not state what lotInfo returns for a lot that exists but has been retired, other than that retired is true.
- The brief does not state whether register can be called by any address or whether there are caller restrictions beyond those listed for retire.

## Example: calling register with ethers v6

This example uses ethers v6.

```javascript
import { ethers } from 'ethers';

const contract = new ethers.Contract(address, abi, provider);
const tx = await contract.register('0x7a2e2e', 500, 4);
const receipt = await tx.wait();
```

The brief does not state the contract address or ABI source, so those values must be supplied from your deployment or artifact.