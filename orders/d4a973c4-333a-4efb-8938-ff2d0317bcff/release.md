# Release: QanatShaftArchive

## Contract going live
QanatShaftArchive (src/QanatShaftArchive.sol)

## Network
Ethereum Sepolia (chain id 11155111)

## Constructor arguments
None. The constructor takes no arguments; chiefSurveyor is set to msg.sender at construction.

## Command to run
Deploy the compiled artifact with the service's configured deployer (the verified order payer 0x9628BF1D2995D2BEffC856412d671042Ea48704e) as the transaction sender, passing an empty constructor argument list.

## What to check once deployed
- chiefSurveyor() returns the deployer address 0x9628BF1D2995D2BEffC856412d671042Ea48704e.
- reportCount() returns 0.
- addInspector/removeInspector only succeed when called by chiefSurveyor.
- fileReport validates empty code, depth 0 or above 300, flow above 2000, grade outside 1-4.
- latestReport reverts with NoReport when no report exists for a given code and shaft.
- ReportFiled, InspectorAdded, InspectorRemoved events are emitted as specified.

## What the contract is for
Tamper-evident chronological archive of qanat shaft inspections: field survey teams (inspectors or the chief surveyor) file reports containing a qanat code, shaft number, depth, flow and condition grade; readers can query counts, individual entries and the latest report per qanat/shaft.
