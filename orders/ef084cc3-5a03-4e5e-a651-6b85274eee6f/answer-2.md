ANSWER: status=Final; created=2016-11-04; constant=MAX_CODE_SIZE; maxCodeSize=24576

## Observations
- OBSERVATION: The page header reads "EIP-170: Contract code size limit" and the status line reads "Final Standards Track: Core" (source: https://eips.ethereum.org/EIPS/eip-170)
- OBSERVATION: The Created field reads "Created 2016-11-04" (source: https://eips.ethereum.org/EIPS/eip-170)
- OBSERVATION: The Parameters section lists "MAX_CODE_SIZE : 0x6000 ( 2**14 + 2**13 )" (source: https://eips.ethereum.org/EIPS/eip-170)
- OBSERVATION: The Specification states that contract creation fails when returned data length exceeds MAX_CODE_SIZE bytes (source: https://eips.ethereum.org/EIPS/eip-170)
- OBSERVATION: The arithmetic 2**14 + 2**13 equals 16384 + 8192 = 24576 bytes (source: https://eips.ethereum.org/EIPS/eip-170)

## Reasoning
- INFERENCE: The status word without a track suffix is "Final", taken from the "Final Standards Track" label on the page (source: https://eips.ethereum.org/EIPS/eip-170)
- INFERENCE: The identifier the text uses for the code-size limit is MAX_CODE_SIZE, as named in the Parameters section (source: https://eips.ethereum.org/EIPS/eip-170)
- INFERENCE: The limit itself is 0x6000 bytes, which equals 24576 bytes from 2**14 + 2**13 (source: https://eips.ethereum.org/EIPS/eip-170)

## Limitations
- UNKNOWN: No second document was opened, so no cross-check of the page content exists beyond the single fetched excerpt (source: https://eips.ethereum.org/EIPS/eip-170)
- UNKNOWN: The excerpt does not state whether "Final" is the only status word on the page or whether other status words appear elsewhere (source: https://eips.ethereum.org/EIPS/eip-170)
