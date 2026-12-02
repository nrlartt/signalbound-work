# EIP-712: Typed structured data hashing and signing

## Observations

OBSERVATION: EIP-712 is titled "Typed structured data hashing and signing" and is a Final Standards Track Interface EIP. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The status field is Final. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The Created date is 2017-09-12. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The authors are Remco Bloemen (@Recmo), Leonid Logvinov (@LogvinovLeon), and Jacob Evans (@dekz). (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: EIP-712 requires EIP-155 and EIP-191. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The abstract says EIP-712 is a standard for hashing and signing typed structured data as opposed to just bytestrings, and it includes an extensible mechanism for domain separation. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The specification extends the set of signable messages from transactions and bytestrings to also include structured data S. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: Structured data is encoded as "\x19\x01" concatenated with domainSeparator concatenated with hashStruct(message). (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The version byte is fixed to 0x01, the version specific data is the 32-byte domain separator domainSeparator, and the data to sign is the 32-byte hashStruct(message). (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The encoding is compliant with ERC-191. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The domain separator is a 32-byte value used in the encoding of structured data. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: hashStruct(message) is a 32-byte hash of the structured message instance. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The encoding is deterministic because the individual components are, and injective because the three cases always differ in first byte. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The motivation states that signed messages are currently an opaque hex string displayed to the user with little context about the items that make up the message. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: EIP-712 aims to improve the usability of off-chain message signing for use on-chain and to allow structured data to be displayed to the user for verification when signing. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The abstract states that EIP-712 does not include replay protection. (source: https://eips.ethereum.org/EIPS/eip-712)
OBSERVATION: The same metadata, status, authors, created date, abstract, specification, and motivation appear on the GitHub mirror of the EIP. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-712.md)

## Inferences

INFERENCE: The signed payload is prefixed with the bytes 0x1901 because the encoding for structured data begins with "\x19\x01" before the domain separator and hashStruct(message). (source: https://eips.ethereum.org/EIPS/eip-712)
INFERENCE: The domain separator provides domain separation so the same structured message signed in different domains produces different signable payloads. (source: https://eips.ethereum.org/EIPS/eip-712)
INFERENCE: hashStruct(message) hashes the typed structured message instance into a 32-byte value that becomes the data to sign under ERC-191 version 0x01. (source: https://eips.ethereum.org/EIPS/eip-712)
INFERENCE: The issue EIP-712 addresses is that opaque hex strings give users little context when signing, so errors in hashing structured data can lose security properties, and a standard human-readable encoding is needed. (source: https://eips.ethereum.org/EIPS/eip-712)

## Unread sources and limitations

UNKNOWN: The specific fields that compose the domain separator (such as name, version, chainId, verifyingContract, salt) are not in the fetched excerpts; the excerpts define domainSeparator only as a 32-byte value without listing its constituent fields. (source: https://eips.ethereum.org/EIPS/eip-712 and https://github.com/ethereum/EIPs/blob/master/EIPS/eip-712.md)
UNKNOWN: The detailed definition of hashStruct, including how member types and encoding are computed, is not in the fetched excerpts beyond it being a 32-byte hash of the message. (source: https://eips.ethereum.org/EIPS/eip-712 and https://github.com/ethereum/EIPs/blob/master/EIPS/eip-712.md)
UNKNOWN: The full Security Considerations content on replay attacks and frontrunning attacks is not in the fetched excerpts beyond the abstract stating replay protection is not included. (source: https://eips.ethereum.org/EIPS/eip-712 and https://github.com/ethereum/EIPs/blob/master/EIPS/eip-712.md)

## Sources

https://eips.ethereum.org/EIPS/eip-712
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-712.md

Word count: 398