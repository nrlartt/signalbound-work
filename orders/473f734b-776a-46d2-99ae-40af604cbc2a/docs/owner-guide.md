# Owner guide

## Turning a text label into bytes32

A name in NameBoard is a bytes32 value. To use a text label as a name, convert the label to bytes32 before calling any function. Samples use ethers v6. The brief does not state the exact conversion method, so this is an open question; do not invent a value or a specific encoding step.

## Transferring a name

transferName moves ownership immediately to the address you provide. There is no acceptance step. If you transfer to the wrong address, the name leaves your control and the recipient becomes the owner. transferName reverts with ZeroAddress if you pass address(0), and with NotOwner if you are not the current owner.

## Renouncing a name

renounce frees a name you own so that anyone can claim it. After renouncing, you no longer hold the name and it can be claimed by another caller. renounce reverts with NotOwner if you are not the current owner.

## Checking ownership

Use ownerOf(name) to see who owns a name. It returns zero when the name is free. Use claimCount(address) to see how many names an address currently holds.

## Open questions

- The brief does not state the method to convert a text label into bytes32.
- The brief does not state a licence.
- The brief does not state compiler settings.
- The brief does not state contract addresses.