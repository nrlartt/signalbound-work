ANSWER: status=Final; created=2020-04-25; nonce_limit=2^64-1; create_result=0

## Observations
OBSERVATION: The page title is "EIP-2681: Limit account nonce to 2^64-1" (source: https://eips.ethereum.org/EIPS/eip-2681)
OBSERVATION: The page header line reads "EIP-2681: Limit account nonce to 2^64-1 🎉 Final Standards Track: Core" (source: https://eips.ethereum.org/EIPS/eip-2681)
OBSERVATION: The header line states "Created 2020-04-25" (source: https://eips.ethereum.org/EIPS/eip-2681)
OBSERVATION: The Specification states "The CREATE and CREATE2 instructions’ execution ends with the result 0 pushed on stack, where the account nonce is 2^64-1" (source: https://eips.ethereum.org/EIPS/eip-2681)

## Reasoning
INFERENCE: The status word is "Final" because the header line labels the EIP as Final Standards Track (source: https://eips.ethereum.org/EIPS/eip-2681)
INFERENCE: The Created date is 2020-04-25 because the header line states Created 2020-04-25 (source: https://eips.ethereum.org/EIPS/eip-2681)
INFERENCE: The nonce upper bound written exactly as the page's title writes it is "2^64-1" because the title is "EIP-2681: Limit account nonce to 2^64-1" (source: https://eips.ethereum.org/EIPS/eip-2681)
INFERENCE: CREATE or CREATE2 pushes 0 on the stack when the account nonce is already at that bound because the Specification states the execution ends with the result 0 pushed on stack where the account nonce is 2^64-1 (source: https://eips.ethereum.org/EIPS/eip-2681)

## Limitations
UNKNOWN: No limitation; all four requested items were stated directly by the single permitted source (source: https://eips.ethereum.org/EIPS/eip-2681)