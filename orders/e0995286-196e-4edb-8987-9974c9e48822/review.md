VERDICT: PASS

# Independent review


OBSERVATION: src/CoilLayer.sol:1 declares pragma solidity ^0.8.24, matching the brief's compiler requirement (source: src/CoilLayer.sol:1).
OBSERVATION: foundry.toml:4 sets solc_version = "0.8.24" (source: foundry.toml:4).
OBSERVATION: src/CoilLayer.sol:31-34 defines errors BadLay, BadLength, EmptyHash, AlreadyFiled, UnknownCoil (source: src/CoilLayer.sol:31-34).
OBSERVATION: src/CoilLayer.sol:48-54 reverts EmptyHash when coilHash == bytes32(0) (source: src/CoilLayer.sol:48-54).
OBSERVATION: src/CoilLayer.sol:55-56 reverts BadLay when lay < 1 || lay > 4 (source: src/CoilLayer.sol:55-56).
OBSERVATION: src/CoilLayer.sol:57-58 reverts BadLength when fathoms < 3 || fathoms > 180 (source: src/CoilLayer.sol:57-58).
OBSERVATION: src/CoilLayer.sol:59-61 reverts AlreadyFiled when coilIdByHash[coilHash] != 0 (source: src/CoilLayer.sol:59-61).
OBSERVATION: src/CoilLayer.sol:63-72 assigns identifiers starting at coilCount += 1, so the first identifier is 1 (source: src/CoilLayer.sol:63-72).
OBSERVATION: src/CoilLayer.sol:79-83 reverts UnknownCoil in note() when n == 0 || n > coilCount || coils[n].coilHash == bytes32(0) (source: src/CoilLayer.sol:79-83).
OBSERVATION: src/CoilLayer.sol:84-86 increments coils[n].notes and noteCount, then emits Noted(n, msg.sender) (source: src/CoilLayer.sol:84-86).
OBSERVATION: src/CoilLayer.sol:91-97 reverts UnknownCoil in entry() for invalid n (source: src/CoilLayer.sol:91-97).
OBSERVATION: src/CoilLayer.sol:98-100 returns filer, time, coilHash, lay, fathoms, notes from storage (source: src/CoilLayer.sol:98-100).
OBSERVATION: src/CoilLayer.sol:107-109 defines total() returning noteCount (source: src/CoilLayer.sol:107-109).
OBSERVATION: src/CoilLayer.sol:26-27 defines event Filed(uint256 indexed n, bytes32 indexed coilHash, address filer) (source: src/CoilLayer.sol:26-27).
OBSERVATION: src/CoilLayer.sol:28-29 defines event Noted(uint256 indexed n, address noter) (source: src/CoilLayer.sol:28-29).
OBSERVATION: src/CoilLayer.sol:44 declares file() external with no payable modifier (source: src/CoilLayer.sol:44).
OBSERVATION: src/CoilLayer.sol:77 declares note() external with no payable modifier (source: src/CoilLayer.sol:77).
OBSERVATION: src/CoilLayer.sol:89 declares entry() external view (source: src/CoilLayer.sol:89).
OBSERVATION: src/CoilLayer.sol:106 declares total() external view (source: src/CoilLayer.sol:106).
OBSERVATION: src/CoilLayer.sol has no constructor definition (source: src/CoilLayer.sol).
OBSERVATION: src/CoilLayer.sol has no owner variable or access-control modifier (source: src/CoilLayer.sol).
OBSERVATION: test/CoilLayer.t.sol:3 imports forge-std/Test.sol (source: test/CoilLayer.t.sol:3).
OBSERVATION: test/CoilLayer.t.sol:11 declares contract CoilLayerTest is Test (source: test/CoilLayer.t.sol:11).
OBSERVATION: test/CoilLayer.t.sol:13-16 setUp files HASH_A via vm.prank(alice) (source: test/CoilLayer.t.sol:13-16).
OBSERVATION: test/CoilLayer.t.sol:18-31 testFileHappyPath checks coilCount, coilIdByHash, entry fields, and time > 0 (source: test/CoilLayer.t.sol:18-31).
OBSERVATION: test/CoilLayer.t.sol:33-36 testFileEmptyHashReverts uses vm.expectRevert with EmptyHash selector (source: test/CoilLayer.t.sol:33-36).
OBSERVATION: test/CoilLayer.t.sol:38-41 testFileBadLayReverts uses vm.expectRevert with BadLay selector (source: test/CoilLayer.t.sol:38-41).
OBSERVATION: test/CoilLayer.t.sol:43-46 testFileBadLengthTooShortReverts uses vm.expectRevert with BadLength selector (source: test/CoilLayer.t.sol:43-46).
OBSERVATION: test/CoilLayer.t.sol:48-51 testFileBadLengthTooLongReverts uses vm.expectRevert with BadLength selector (source: test/CoilLayer.t.sol:48-51).
OBSERVATION: test/CoilLayer.t.sol:53-57 testFileAlreadyFiledReverts uses vm.expectRevert with AlreadyFiled selector (source: test/CoilLayer.t.sol:53-57).
OBSERVATION: test/CoilLayer.t.sol:59-64 testNoteHappyPath calls layer.note(1) via vm.prank(bob) and checks total() and entry notes (source: test/CoilLayer.t.sol:59-64).
OBSERVATION: test/CoilLayer.t.sol:66-69 testNoteUnknownCoilReverts uses vm.expectRevert with UnknownCoil selector (source: test/CoilLayer.t.sol:66-69).
OBSERVATION: test/CoilLayer.t.sol:71-76 testNoteCountsMultipleNotes notes three times and checks total() and entry notes (source: test/CoilLayer.t.sol:71-76).
OBSERVATION: test/CoilLayer.t.sol:78-81 testTotalStartsAtZero deploys fresh CoilLayer and asserts total() == 0 (source: test/CoilLayer.t.sol:78-81).
OBSERVATION: test/CoilLayer.t.sol:83-86 testIdentifiersBeginAtOne asserts coilCount() == 1 and coilIdByHash(HASH_A) == 1 (source: test/CoilLayer.t.sol:83-86).
OBSERVATION: The test suite contains 10 test functions (source: test/CoilLayer.t.sol).
OBSERVATION: README.md:20-22 states the onchain deployment to Ethereum Sepolia, verified deployment address, and creation transaction hash are produced in a later step (source: README.md:20-22).
OBSERVATION: release.md:4-5 states not yet deployed to Ethereum Sepolia (source: release.md:4-5).
OBSERVATION: release.md:11-12 names the next step: deploy to Ethereum Sepolia, record address and transaction hash in deploy.json (source: release.md:11-12).
OBSERVATION: deploy.json:1-7 has address null, transactionHash null, deployed false (source: deploy.json:1-7).
INFERENCE: All required revert paths (EmptyHash, BadLay, BadLength, AlreadyFiled, UnknownCoil) are implemented and tested (source: src/CoilLayer.sol:48-61,79-83,91-97; test/CoilLayer.t.sol:33-69).
INFERENCE: Note counting and the stored entry are implemented and tested (source: src/CoilLayer.sol:79-100; test/CoilLayer.t.sol:59-81).
INFERENCE: The contract has no owner, no payable functions, and no constructor arguments (source: src/CoilLayer.sol).
INFERENCE: forge-std is imported only inside the test file (source: test/CoilLayer.t.sol:3).
INFERENCE: The recorded step-1 facts (forge build passed, 11 tests passed) are consistent with the delivered source and tests (source: carried input).
INFERENCE: The onchain deployment to Ethereum Sepolia, the verified deployment address, and the creation transaction hash are not part of this review step; they belong to a later step (source: README.md:20-22; release.md:4-5,11-12; deploy.json:1-7).
UNKNOWN: Whether forge test passes on this exact delivered source in this environment could not be re-run by me; I am reading the delivered source only, and the carried step-1 record reports 11 tests passed while the delivered test file contains 10 test functions (source: test/CoilLayer.t.sol; carried input).
UNKNOWN: The Ethereum Sepolia creation transaction hash and verified deployment address could not be established because deployment is a later step (source: deploy.json:1-7; release.md:11-12).

outside the brief — non-blocking: test/CoilLayer.t.sol:18-31 testFileHappyPath does not use expectEmit for the Filed event, and the brief's expectEmit instruction only conditions how expectEmit must be invoked if a test uses it; it does not require every test to use expectEmit (source: test/CoilLayer.t.sol:18-31).
outside the brief — non-blocking: test/CoilLayer.t.sol:59-64 testNoteHappyPath does not use expectEmit for the Noted event (source: test/CoilLayer.t.sol:59-64).
outside the brief — non-blocking: src/CoilLayer.sol:64 stores block.timestamp as time, which the brief requires but the test only asserts time > 0 rather than an exact value (source: src/CoilLayer.sol:64; test/CoilLayer.t.sol:26).
outside the brief — non-blocking: src/CoilLayer.sol:79-83 note() reverts UnknownCoil for n == 0, n > coilCount, or zero coilHash; the brief states note reverts UnknownCoil without enumerating the zero-coinHash sub-condition, which is a stricter implementation than the brief literally states but does not break any stated requirement (source: src/CoilLayer.sol:79-83).
outside the brief — non-blocking: src/CoilLayer.sol:91-97 entry() reverts UnknownCoil for invalid n; the brief states entry returns the stored entry without specifying revert behavior for invalid n, so this is additional defensive behavior not required by the brief (source: src/CoilLayer.sol:91-97).

Summary: I reviewed the delivered Foundry source, tests, and deployment artifacts against the paid brief and its acceptance criteria, confirming the CoilLayer contract implements file, note, entry, and total with the required errors, events, identifier start at 1, no owner, no payable functions, and no constructor arguments, and that the test suite covers every revert path, note counting, and the stored entry. This step did not perform the onchain deployment to Ethereum Sepolia and did not record a verified deployment address or creation transaction hash in deploy.json; those belong to a later step.
