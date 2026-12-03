ANSWER: status=Final; created=2018-06-07; interfaceId=0x7f5828d0; event=OwnershipTransferred

## Observations
OBSERVATION: The EIP-173 page header states "Final Standards Track: ERC ERC-173: Contract Ownership Standard" (source: https://eips.ethereum.org/EIPS/eip-173)
OBSERVATION: The page states "Created 2018-06-07" (source: https://eips.ethereum.org/EIPS/eip-173)
OBSERVATION: The interface comment states "the ERC-165 identifier for this interface is 0x7f5828d0" (source: https://eips.ethereum.org/EIPS/eip-173)
OBSERVATION: The interface declares "event OwnershipTransferred ( address indexed previousOwner , address indexed newOwner )" and the specification says "This emits when ownership of a contract changes" (source: https://eips.ethereum.org/EIPS/eip-173)

## Reasoning
INFERENCE: The bare status word is "Final" because the header labels the EIP as Final Standards Track (source: https://eips.ethereum.org/EIPS/eip-173)
INFERENCE: The Created date is 2018-06-07 as stated on the page (source: https://eips.ethereum.org/EIPS/eip-173)
INFERENCE: The ERC-165 interfaceId is 0x7f5828d0 because the interface comment explicitly assigns it (source: https://eips.ethereum.org/EIPS/eip-173)
INFERENCE: The event emitted on a change of owner is OwnershipTransferred because the interface declares it and the specification says it emits when ownership changes (source: https://eips.ethereum.org/EIPS/eip-173)

## Limitations
UNKNOWN: None of the four requested facts remain unproved; all were stated plainly in the fetched EIP-173 excerpt (source: https://eips.ethereum.org/EIPS/eip-173)