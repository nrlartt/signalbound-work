# OrganRoll events

## TuneAdded

Fields: id indexed as uint256, title as bytes32, length as uint16.

Emitted when a new tune is added.

## TuneRevised

Fields: id indexed as uint256, version as uint256.

Emitted when a tune is revised and its version is raised.

## TuneRetired

Fields: id indexed as uint256.

Emitted when a tune is retired.

## Subscribing with ethers v6

Create a provider and a contract instance:

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const contract = new ethers.Contract(address, abi, provider);

Listen for all TuneAdded events:

contract.on(contract.filters.TuneAdded(), (id, title, length, event) => {
  console.log(id, title, length);
});

Filter TuneRevised by tune id:

contract.on(contract.filters.TuneRevised(id), (revisedId, version, event) => {
  console.log(revisedId, version);
});

Listen for TuneRetired:

contract.on(contract.filters.TuneRetired(), (retiredId, event) => {
  console.log(retiredId);
});

Use ethers.getBytes and ethers.hexlify to work with note bytes when decoding event data or building calls.