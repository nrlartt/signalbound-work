# EIP-4399: Supplant DIFFICULTY opcode with PREVRANDAO

## Observations
OBSERVATION: EIP-4399 is titled "Supplant DIFFICULTY opcode with PREVRANDAO" and exposes beacon chain randomness in the EVM by supplanting DIFFICULTY opcode semantics. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: Status is Final, type is Standards Track, category is Core, created 2021-10-30, authors Mikhail Kalinin (@mkalinin) and Danny Ryan (@djrtwo), and it requires EIP-3675. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-4399.md)
OBSERVATION: The EIP supplants the semantics of the return value of the existing DIFFICULTY (0x44) opcode and renames the opcode to PREVRANDAO (0x44). (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: After the change, the DIFFICULTY (0x44) instruction returns the output of the randomness beacon provided by the beacon chain. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: Beginning with TRANSITION_BLOCK, client software MUST set mixHash, field number 13 (0-indexed) in a block header, to the latest RANDAO mix of the post beacon state of the previous block. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: Beginning with TRANSITION_BLOCK, the DIFFICULTY (0x44) instruction MUST return the value of the mixHash field, and its gas cost remains unchanged. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: The mixHash field SHOULD be renamed to prevRandao and the DIFFICULTY (0x44) opcode SHOULD be renamed to PREVRANDAO (0x44). (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: At TRANSITION_BLOCK of the PoS upgrade described in EIP-3675, the difficulty block field MUST be 0 thereafter because there is no longer any PoW seal on the block, so DIFFICULTY no longer has its previous semantic meaning nor a clear correct value to return. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: Mixing RANDAO output into a block header may contribute to uniqueness of the block hash when other header fields match another block's header. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: Using mixHash instead of difficulty avoids a class of hidden forkchoice bugs after the PoS upgrade, because pre-EIP-3675 client logic depends on difficulty as the basis of PoW fork choice. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: The value returned by the instruction mixed with other values is a common pattern used by smart contracts to obtain randomness, so returning beacon chain RANDAO outputs with the same opcode number makes the PoS upgrade backwards compatible for existing contracts. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: A return value greater than 2**64 indicates the transaction is being executed in the PoS block, allowing contracts and decompilers to determine whether the PoS upgrade has happened. (source: https://eips.ethereum.org/EIPS/eip-4399)
OBSERVATION: Security considerations include Biasability, Predictability, and Tips for application developers. (source: https://eips.ethereum.org/EIPS/eip-4399)

## Inferences
INFERENCE: The opcode byte 0x44 is reused; it now returns the mixHash field value, which comes from the latest RANDAO mix of the post beacon state of the previous block. (source: https://eips.ethereum.org/EIPS/eip-4399)
INFERENCE: The old name was replaced because difficulty no longer has meaning under PoS, while PREVRANDAO reflects the beacon chain RANDAO value now returned. (source: https://eips.ethereum.org/EIPS/eip-4399)
INFERENCE: The proposer's exact degree of influence over the RANDAO value and the specific developer tips are not stated in the fetched excerpts. (source: https://eips.ethereum.org/EIPS/eip-4399)

## Unread sources and limitations
UNKNOWN: The detailed Security Considerations text on Biasability, Predictability, and Tips for application developers, including how much influence a proposer has over the value and the advice on using it as randomness, could not be established because the fetched excerpts list those section headings but do not include their body text. (source: https://eips.ethereum.org/EIPS/eip-4399)

## Sources
https://eips.ethereum.org/EIPS/eip-4399
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-4399.md

Word count: 297