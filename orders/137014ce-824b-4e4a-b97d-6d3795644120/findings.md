# Findings

Independent verification report for the clean-room rebuild.

NO-FINDINGS: checked src/computeFeeTier.mjs against every requirement in spec.md and found the invalid-input rejection, zero case, tier boundaries, floor fee, minimum fee, fee cap, net lower bound, and integer fields implemented; checked test/computeFeeTier.test.mjs and found coverage for each listed boundary and invalid input; checked README.md and found stated limitations under Open questions.

OBSERVATION: src/computeFeeTier.mjs lines 1-36 implement validation, tier selection, floor calculation, minimum fee, fee cap, and net calculation (source: src/computeFeeTier.mjs, lines 1-36).
INFERENCE: the implementation matches requirements 1-10 in spec.md (source: OBSERVATION above and spec.md Requirements 1-10).
OBSERVATION: test/computeFeeTier.test.mjs contains tests for -1, 1.5, 0, 1, 9999, 10000, 99999, 100000, 100001, and a very large integer (source: test/computeFeeTier.test.mjs, lines 1-52).
INFERENCE: the shipped tests exercise every test case named in spec.md (source: OBSERVATION above and spec.md Test cases).
OBSERVATION: README.md includes an Open questions section stating unspecified behavior for BigInt and beyond-safe-integer precision (source: README.md, Open questions section).
INFERENCE: README.md states what the implementation cannot do (source: OBSERVATION above).
UNKNOWN: whether `node --test` passes in the target Node.js 22+ environment could not be established because this verification was source-only and did not execute commands (source: package.json test script and test files inspected, no execution performed).