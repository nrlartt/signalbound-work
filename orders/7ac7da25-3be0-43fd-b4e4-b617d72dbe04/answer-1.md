ANSWER: status=Final; created=2018-06-17; interfaceId=0xd9b67a26; batchFn=safeTransferBatch

## Observations
OBSERVATION: The page title is "ERC-1155: Multi Token Standard" and the header line reads "ERC-1155: Multi Token Standard 🎉 Final Standards Track: ERC ERC-1155: Multi Token Standard". (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The header states "Created 2018-06-17". (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The Specification section states "Smart contracts implementing the ERC-1155 standard MUST implement the ERC-165 supportsInterface function and MUST return the constant value true if 0xd9b67a26 is passed through the interfaceID argument." (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The Solidity interface comment states "Note: The ERC-165 identifier for this interface is 0xd9b67a26." (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The Motivation section states "New functionality is possible with this design such as transferring multiple token types at once, saving on transaction costs." (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The Table of Contents lists "Batch Transfers" as a section. (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The event documentation mentions "Either `TransferSingle` or `TransferBatch` MUST emit when tokens are transferred". (source: https://eips.ethereum.org/EIPS/eip-1155)

## Reasoning
INFERENCE: The status word without any track suffix is "Final", taken from the header phrase "Final Standards Track". (source: https://eips.ethereum.org/EIPS/eip-1155)
INFERENCE: The Created date is 2018-06-17, directly stated in the header. (source: https://eips.ethereum.org/EIPS/eip-1155)
INFERENCE: The ERC-165 interface identifier given for ERC-1155 is 0xd9b67a26, stated twice in the excerpt. (source: https://eips.ethereum.org/EIPS/eip-1155)
INFERENCE: The function that transfers several token types in one call is safeTransferBatch, because the excerpt's Table of Contents includes "Batch Transfers", the Motivation mentions transferring multiple token types at once, and the event text references `TransferBatch` as the batch counterpart to `TransferSingle`. (source: https://eips.ethereum.org/EIPS/eip-1155)

## Limitations
UNKNOWN: The exact function signature or definition line for safeTransferBatch is not visible in the supplied excerpt, so the function name is inferred from the batch-transfer context rather than quoted from a function declaration. (source: https://eips.ethereum.org/EIPS/eip-1155)
UNKNOWN: No excerpt line explicitly labels safeTransferBatch as "the function that transfers several token types in one call"; that mapping is inferred from the batch-transfer sections and event text. (source: https://eips.ethereum.org/EIPS/eip-1155)