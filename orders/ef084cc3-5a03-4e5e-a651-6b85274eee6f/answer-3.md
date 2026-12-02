ANSWER: status=Final; created=2016-11-04; constant=MAX_CODE_SIZE; maxCodeSize=24576

## Observations
OBSERVATION: The page title is "EIP-170: Contract code size limit" and the header line reads "EIP-170: Contract code size limit 🎉 Final Standards Track: Core EIP-170: Contract code size limit Authors Vitalik Buterin ( @vbuterin ) Created 2016-11-04" (source: https://eips.ethereum.org/EIPS/eip-170)
OBSERVATION: The Parameters section states "MAX_CODE_SIZE : 0x6000 ( 2**14 + 2**13 )" (source: https://eips.ethereum.org/EIPS/eip-170)
OBSERVATION: The Specification section states "if contract creation initialization returns data with length of more than MAX_CODE_SIZE bytes, contract creation fails with an out of gas error" (source: https://eips.ethereum.org/EIPS/eip-170)

## Reasoning
INFERENCE: The status word without a track suffix is "Final", taken from "Final Standards Track" in the page header (source: https://eips.ethereum.org/EIPS/eip-170)
INFERENCE: The Created date is 2016-11-04, taken directly from "Created 2016-11-04" in the page header (source: https://eips.ethereum.org/EIPS/eip-170)
INFERENCE: The identifier the text uses for the code-size limit is MAX_CODE_SIZE, from the Parameters line "MAX_CODE_SIZE : 0x6000 ( 2**14 + 2**13 )" (source: https://eips.ethereum.org/EIPS/eip-170)
INFERENCE: The limit in bytes is 24576, because 0x6000 equals 2**14 + 2**13 = 16384 + 8192 = 24576 bytes (source: https://eips.ethereum.org/EIPS/eip-170)

## Limitations
UNKNOWN: None of the four requested facts remain unproved; each was stated plainly in the single source excerpt (source: https://eips.ethereum.org/EIPS/eip-170)