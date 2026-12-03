# EIP-2098: Compact Signature Representation

## Observations
OBSERVATION: Source 1 is titled "ERC-2098: Compact Signature Representation" and its status is Final Standards Track: ERC. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 lists the Created date as 2019-03-14. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 lists the authors as Richard Moore (@ricmoo) and Nick Johnson (nick@ethereum.org). (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states that signatures currently require 65 bytes and that compact signatures reduce this to 64 bytes, which remains 64 bytes when word-aligned. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states that a secp256k1 signature consists of r, s, and yParity, where r is the x component on the curve and s is the challenge solution. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states that yParity is always 0 or 1, canonically historically 27 and 28, and indicates which of the two possible curve solutions was intended by indicating its parity. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states that the top bit of s is always 0 due to canonical signatures introduced as a constraint in Homestead. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states that yParity is stored by hijacking the top bit of the s parameter, producing [256-bit r value][1-bit yParity value][255-bit s value]. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 gives the Python functions to_compact and to_canonical: to_compact returns r and yParityAndS = (yParity << 255) | s; to_canonical returns s = yParityAndS & ((1 << 255) - 1) and yParity = yParityAndS >> 255. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states the motivation is to simplify handling transactions in client code, reduce gas costs, and reduce transaction sizes. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states that RLP-encoded transactions save the 1.5 bytes required for yParity with compact signatures. (source: https://eips.ethereum.org/EIPS/eip-2098)
OBSERVATION: Source 1 states that backwards compatibility holds because the compact representation uses 2 parameters and is 64 bytes long, while canonical signatures involve 3 separate parameters and are 65 bytes long. (source: https://eips.ethereum.org/EIPS/eip-2098)

## Inferences
INFERENCE: The compact form is 64 bytes because 32 bytes for r plus 32 bytes for the combined yParityAndS field equals 64 bytes, with yParity packed into the top bit of s. (source: https://eips.ethereum.org/EIPS/eip-2098)

## Unread sources and limitations
UNKNOWN: Source 2 did not provide the EIP text, status history, authors, Created date, specification, motivation, or test cases because it only contains a move notice; these facts come from source 1. (source: worker fetch result for source 2)

## Sources
https://eips.ethereum.org/EIPS/eip-2098

Word count: 302