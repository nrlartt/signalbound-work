# Verification findings: HullCatalogue (step 2 of 4, verify)

Scope: a source-only reading of the delivered bundle against the paid brief and the recorded step-1 checks. Nothing was compiled, executed or deployed in this step.

## Findings

NO-FINDINGS: every action, role, error, event, view and constructor rule the brief names is present in src/HullCatalogue.sol, the four required tests exist and match the recorded run, and script/Deploy.s.sol matches the specified shape. No requirement is broken.

## Behaviour checked against the brief

OBSERVATION: The constructor takes no parameters and sets `masterBuilder = msg.sender`, so the deployer becomes masterBuilder. (source: src/HullCatalogue.sol, constructor and `address public immutable masterBuilder`)

OBSERVATION: No function or constructor is marked payable, and there is no receive or fallback. (source: src/HullCatalogue.sol, whole file)

OBSERVATION: src/HullCatalogue.sol has no import statements, so forge-std appears only in test/HullCatalogue.t.sol and script/Deploy.s.sol. (source: src/HullCatalogue.sol; test/HullCatalogue.t.sol line 5; script/Deploy.s.sol line 5)

OBSERVATION: `recordHull(string calldata, string calldata, uint16)` reverts NotMasterBuilder first, then BadName if the name is under 2 or over 32 bytes, BadTimber if the timber is under 2 or over 20 bytes, and BadLength if lengthCm is under 200 or over 1500. (source: src/HullCatalogue.sol, recordHull)

OBSERVATION: Ids come from `++hullCount`, so the first hull gets id 1. The function emits `HullRecorded(id, name, lengthCm)` with id indexed, matching the declared event. (source: src/HullCatalogue.sol, recordHull and the event declaration)

OBSERVATION: `markSeaworthy(uint256 id, bool status)` reverts NotMasterBuilder, then NoSuchHull when the stored name is empty. Every recorded hull has a name of at least 2 bytes, so an empty name reliably means the id does not exist. (source: src/HullCatalogue.sol, markSeaworthy and the name-length check in recordHull)

OBSERVATION: seaworthyCount is incremented on a false-to-true change and decremented on a true-to-false change. (source: src/HullCatalogue.sol, markSeaworthy)

OBSERVATION: `hullOf(uint256)` returns (name, timber, lengthCm, launchedAt, seaworthy) with the types the brief gives. `hullCount()` and `seaworthyCount()` exist as public state variable getters. (source: src/HullCatalogue.sol, hullOf and the public declarations)

OBSERVATION: script/Deploy.s.sol `run()` contains only `vm.startBroadcast(); new HullCatalogue(); vm.stopBroadcast();`, as the brief specifies. (source: script/Deploy.s.sol)

OBSERVATION: test/HullCatalogue.t.sol has exactly four test functions: testRecordAndRead, testMarkSeaworthyRaisesCount, testUnmarkingLowersCount and testNonBuilderReverts. These match the four the brief names. (source: test/HullCatalogue.t.sol)

INFERENCE: The delivered source implements every behaviour the brief names, and the four shipped tests map one-to-one to the four required tests. (source: the observations above)

## Recorded checks versus the delivery

OBSERVATION: The recorded forge test result is one suite with 4 tests passed, 0 failed. (source: step 1 forge test record)

INFERENCE: The recorded count of 4 equals the number of test functions in the delivered test file, so the record is consistent with what was shipped. (source: step 1 forge test record; test/HullCatalogue.t.sol)

OBSERVATION: The record shows 1 contract artifact and a Solc 0.8.24 build. foundry.toml pins `solc_version = "0.8.24"`. (source: step 1 compiled artifacts and forge build records; foundry.toml)

INFERENCE: The recorded compile is consistent with the delivered configuration and a single src contract. (source: the two observations above)

## Observations that are not findings

OBSERVATION: src/HullCatalogue.sol uses `pragma solidity ^0.8.24`, while the brief says Solidity 0.8.24. foundry.toml pins the compiler to 0.8.24, so the compiled build is on the required version. (source: src/HullCatalogue.sol line 2; foundry.toml)

OBSERVATION: SeaworthyUpdated is emitted only when the status actually changes. Setting a hull to its current status emits nothing and changes no state. The brief does not say whether a no-change call must emit. (source: src/HullCatalogue.sol, markSeaworthy; the brief's events line)

OBSERVATION: The contract adds a public `hulls` mapping getter and a `require(seaworthyCount > 0, "seaworthyCount underflow")` string revert. The brief does not ask for either. The require looks unreachable because the count only drops after a prior increment. `hullOf` also reverts NoSuchHull for unknown ids, which the brief does not specify. (source: src/HullCatalogue.sol, `hulls` mapping, markSeaworthy and hullOf)

OBSERVATION: The tests do not exercise BadName, BadTimber, BadLength or NoSuchHull. They also do not test markSeaworthy called by a non-builder, and they do not assert launchedAt. testRecordAndRead and testMarkSeaworthyRaisesCount declare unused local variables. The brief fixes the suite at four named tests, so the thin coverage is not a breach. (source: test/HullCatalogue.t.sol; the brief's test list)

OBSERVATION: README.md shows address, transaction hash and block number as "pending", and review.md, release.md and deploy.json are not in the bundle. This is expected before the deploy step. (source: README.md, Deployment section; the step 2 of 4 description)

OBSERVATION: The step-1 record lists openzeppelin-contracts as a dependency, but no source file imports it. (source: step 1 foundry-deps record; all five delivered files)

OBSERVATION: The README and the delivered files contain no private keys, seed phrases or RPC URLs. The README uses the placeholder `$SEPOLIA_RPC_URL`. (source: README.md; all delivered files)

## What a source-only reading could not establish

UNKNOWN: Whether `forge build` and `forge test` really produced the recorded results, including the bytecode hash. I only had the recorded summaries and could not re-run them. (source: step 1 records; no execution available in this step)

UNKNOWN: Whether the calldata-to-memory string conversion in recordHull, the gas cost of storing strings, and the EVM version default behave as expected on Sepolia. I could only read the code and not execute it. (source: src/HullCatalogue.sol; foundry.toml has no evm_version setting)

UNKNOWN: Whether the lib/ directory contains a forge-std version that resolves `forge-std/Test.sol` and `forge-std/Script.sol` without a remappings entry. Only the recorded pass of foundry-deps and the build speaks to it. (source: foundry.toml, which has libs = ["lib"] and no remappings; step 1 records)

UNKNOWN: Whether a real mined creation transaction exists on Sepolia (chain 11155111), and whether the contract is source-verified there. No address, hash or block number is delivered yet. (source: README.md shows "pending"; no deploy.json in the bundle)
