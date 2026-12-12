ANSWER: status=Final; created=2020-04-25; nonce_limit=2^64-1; create_result=0

## Observations
OBSERVATION: The page title is "EIP-2681: Limit account nonce to 2^64-1" (source: https://eips.ethereum.org/EIPS/eip-2681)
OBSERVATION: The header line reads "🎉 Final Standards Track: Core EIP-2681: Limit account nonce to 2^64-1" (source: https://eips.ethereum.org/EIPS/eip-2681)
OBSERVATION: The header line includes "Created 2020-04-25" (source: https://eips.ethereum.org/EIPS/eip-2681)
OBSERVATION: The Specification states: "The CREATE and CREATE2 instructions’ execution ends with the result 0 pushed on stack, where the account nonce is 2^64-1" (source: https://eips.ethereum.org/EIPS/eip-2681)

## Reasoning
INFERENCE: The status word is "Final" because the header line explicitly says "Final Standards Track" (source: https://eips.ethereum.org/EIPS/eip-2681)
INFERENCE: The Created date is 2020-04-25 because the header line states "Created 2020-04-25" (source: https://eips.ethereum.org/EIPS/eip-2681)
INFERENCE: The nonce upper bound written exactly as the page's title writes it is "2^64-1" because the title is "EIP-2681: Limit account nonce to 2^64-1" (source: https://eips.ethereum.org/EIPS/eip-2681)
INFERENCE: CREATE or CREATE2 pushes 0 on the stack when the account nonce is already at that bound because the Specification says the execution ends with the result 0 pushed on stack where the account nonce is 2^64-1 (source: https://eips.ethereum.org/EIPS/eip-2681)

## Limitations
UNKNOWN: No limitation; all four requested items are stated directly in the single supplied source (source: https://eips.ethereum.org/EIPS/eip-2681)