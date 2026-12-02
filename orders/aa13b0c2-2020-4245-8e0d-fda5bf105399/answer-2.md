ANSWER: status=Final; created=2018-01-24; interfaceId=0x80ac58cd; metadataId=0x5b5e139f

## Observations
OBSERVATION: The EIP-721 page header states "Final Standards Track: ERC" and the status word is Final (source: https://eips.ethereum.org/EIPS/eip-721)
OBSERVATION: The page states "Created 2018-01-24" (source: https://eips.ethereum.org/EIPS/eip-721)
OBSERVATION: The ERC721 interface comment states "the ERC-165 identifier for this interface is 0x80ac58cd" (source: https://eips.ethereum.org/EIPS/eip-721)
OBSERVATION: The optional metadata extension interface comment states "the ERC-165 identifier for this interface is 0x5b5e139f" (source: https://eips.ethereum.org/EIPS/eip-721)

## Reasoning
INFERENCE: The status word is Final because the header says "Final Standards Track" and the track suffix "Standards Track" is omitted per the brief (source: https://eips.ethereum.org/EIPS/eip-721)
INFERENCE: The Created date is 2018-01-24 as stated on the page (source: https://eips.ethereum.org/EIPS/eip-721)
INFERENCE: The ERC-721 interface identifier is 0x80ac58cd because the ERC721 interface comment explicitly assigns it (source: https://eips.ethereum.org/EIPS/eip-721)
INFERENCE: The optional metadata extension interface identifier is 0x5b5e139f because the ERC721Metadata interface comment explicitly assigns it (source: https://eips.ethereum.org/EIPS/eip-721)

## Limitations
UNKNOWN: No limitation; all four requested values were stated plainly in the single fetched source (source: https://eips.ethereum.org/EIPS/eip-721)