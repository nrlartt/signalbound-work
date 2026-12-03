# EIP-1014 Skinny CREATE2 cited note

## Observations
OBSERVATION: EIP-1014 is titled "Skinny CREATE2," is Final Standards Track Core, authored by Vitalik Buterin (@vbuterin), and was created 2018-04-20. (source: https://eips.ethereum.org/EIPS/eip-1014)
OBSERVATION: The same metadata appears on the GitHub page: author Vitalik Buterin (@vbuterin), category Core, type Standards Track, status Final, created 2018-04-20. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1014.md)
OBSERVATION: EIP-1014 adds opcode CREATE2 at 0xf5, taking 4 stack arguments: endowment, memory_start, memory_length, salt. (source: https://eips.ethereum.org/EIPS/eip-1014)
OBSERVATION: CREATE2 behaves like CREATE (0xf0) except it uses keccak256(0xff ++ address ++ salt ++ keccak256(init_code))[12:] instead of the sender-and-nonce hash. (source: https://eips.ethereum.org/EIPS/eip-1014)
OBSERVATION: 0xff is one byte, address is always 20 bytes, salt is always 32 bytes, so the final hashing preimage is exactly 85 bytes long. (source: https://eips.ethereum.org/EIPS/eip-1014)
OBSERVATION: The stated motivation is to allow actual or counterfactual interactions with addresses that do not yet exist on-chain but can be relied on to only possibly eventually contain code created by a particular init code, important for state-channel use cases. (source: https://eips.ethereum.org/EIPS/eip-1014)
OBSERVATION: If the destination address already has nonzero nonce or nonempty code, creation throws immediately, as if the first byte of init code were an invalid opcode, applying retroactively from genesis. (source: https://eips.ethereum.org/EIPS/eip-1014)
OBSERVATION: The GitHub page repeats the opcode value, stack arguments, address formula, 85-byte preimage, motivation, and collision behavior identically. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1014.md)

## Inferences
INFERENCE: Both fetched pages agree on every requested fact, so no conflict needed resolution. (source: https://eips.ethereum.org/EIPS/eip-1014 and https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1014.md)

## Unread sources and limitations
UNKNOWN: not applicable; both requested sources were read successfully.

## Sources
https://eips.ethereum.org/EIPS/eip-1014
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1014.md
Word count: 209