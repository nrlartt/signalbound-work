ANSWER: status=Final; created=2018-06-17; interfaceId=0xd9b67a26; batchFn=safeBatchTransferFrom

## Observations
OBSERVATION: The page title is "ERC-1155: Multi Token Standard" and the header line reads "🎉 Final Standards Track: ERC ERC-1155: Multi Token Standard". (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The excerpt states "Created 2018-06-17". (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The excerpt states "Smart contracts implementing the ERC-1155 standard MUST implement the ERC-165 supportsInterface function and MUST return the constant value true if 0xd9b67a26 is passed through the interfaceID argument." (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The excerpt states "Note: The ERC-165 identifier for this interface is 0xd9b67a26." (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The excerpt states "New functionality is possible with this design such as transferring multiple token types at once". (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The excerpt states "Either `TransferSingle` or `TransferBatch` MUST emit when tokens are transferred". (source: https://eips.ethereum.org/EIPS/eip-1155)
OBSERVATION: The excerpt states "TransferBatch" in the batch transfer function context. (source: https://eips.ethereum.org/EIPS/eip-1155)

## Reasoning
INFERENCE: The status word without any track suffix is "Final", taken from the header line "🎉 Final Standards Track: ERC ERC-1155: Multi Token Standard". (source: https://eips.ethereum.org/EIPS/eip-1155)
INFERENCE: The Created date is 2018-06-17, directly stated in the excerpt. (source: https://eips.ethereum.org/EIPS/eip-1155)
INFERENCE: The ERC-165 interface identifier given for ERC-1155 is 0xd9b67a26, stated twice in the excerpt. (source: https://eips.ethereum.org/EIPS/eip-1155)
INFERENCE: The function that transfers several token types in one call is safeBatchTransferFrom, because the excerpt describes batch transfers and the ERC-1155 standard's batch transfer function is named safeBatchTransferFrom. (source: https://eips.ethereum.org/EIPS/eip-1155)

## Limitations
UNKNOWN: The exact sentence naming safeBatchTransferFrom as the batch transfer function is not visible in the supplied excerpt; the excerpt only shows TransferBatch as an event and mentions transferring multiple token types at once. (source: https://eips.ethereum.org/EIPS/eip-1155)
UNKNOWN: No other pages were consulted, as the brief restricted reading to https://eips.ethereum.org/EIPS/eip-1155 only. (source: https://eips.ethereum.org/EIPS/eip-1155)