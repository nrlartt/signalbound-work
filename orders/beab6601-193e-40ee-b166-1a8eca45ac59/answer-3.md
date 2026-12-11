ANSWER: status=Final Standards Track; created=2017-02-13; opcode=0xfa; args=6

## Observations
OBSERVATION: The EIP-214 page labels the EIP as "Final Standards Track" (source: https://eips.ethereum.org/EIPS/eip-214)
OBSERVATION: The Created date on the EIP-214 page is 2017-02-13 (source: https://eips.ethereum.org/EIPS/eip-214)
OBSERVATION: The STATICCALL opcode is assigned 0xfa (source: https://eips.ethereum.org/EIPS/eip-214)
OBSERVATION: STATICCALL takes only 6 arguments, with the value argument excluded and taken to be zero (source: https://eips.ethereum.org/EIPS/eip-214)
OBSERVATION: CALL takes a value argument, while STATICCALL omits it (source: https://eips.ethereum.org/EIPS/eip-214)
UNKNOWN: The exact total number of arguments CALL takes is not stated on the page (source: https://eips.ethereum.org/EIPS/eip-214)

## Reasoning
INFERENCE: The status word is "Final Standards Track" because the page header states "Final Standards Track: Core" (source: https://eips.ethereum.org/EIPS/eip-214)
INFERENCE: The Created date is 2017-02-13 because the page metadata states "Created 2017-02-13" (source: https://eips.ethereum.org/EIPS/eip-214)
INFERENCE: The STATICCALL opcode byte is 0xfa because the Specification section states "Opcode: 0xfa" (source: https://eips.ethereum.org/EIPS/eip-214)
INFERENCE: STATICCALL takes 6 arguments compared with CALL because the Specification states STATICCALL takes only 6 arguments with the value argument excluded, while CALL includes a value argument (source: https://eips.ethereum.org/EIPS/eip-214)

## Limitations
LIMITATION: The page does not state the exact total argument count of CALL, so the comparison rests on STATICCALL taking 6 arguments with the value argument omitted (source: https://eips.ethereum.org/EIPS/eip-214)