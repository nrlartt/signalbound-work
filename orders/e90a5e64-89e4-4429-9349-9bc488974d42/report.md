# EIP-2929: Gas cost increases for state access opcodes

## Observations
OBSERVATION: EIP-2929 is titled "Gas cost increases for state access opcodes" and is Final, Standards Track, Core. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: EIP-2929 was created 2020-09-01. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: EIP-2929 authors are Vitalik Buterin (@vbuterin) and Martin Swende (@holiman). (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: COLD_SLOAD_COST is 2100. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: COLD_ACCOUNT_ACCESS_COST is 2600. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: WARM_STORAGE_READ_COST is 100. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: FORK_BLOCK is 12244000. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: For blocks where block.number >= FORK_BLOCK, a transaction maintains a set accessed_addresses: Set[Address]. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: The fetched eips.ethereum.org excerpt ends mid-sentence at "maintain a set accessed_addresses: Set[Address] and acces", so the full definition of accessed_addresses and accessed_storage_keys, their initialisation, and the complete opcode cost list are not present in that excerpt. (source: https://eips.ethereum.org/EIPS/eip-2929)
OBSERVATION: The GitHub excerpt repeats the Simple Summary and Abstract, which state that SLOAD (0x54) increases to 2100, the *CALL opcode family (0xf1, f2, f4, fA), BALANCE (0x31) and the EXT* opcode family (0x3b, 0x3c, 0x3f) increase to 2600, and that precompiles and already-accessed addresses and storage slots are exempted with a decreased gas cost. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2929.md)
OBSERVATION: The GitHub excerpt states the EIP reforms SSTORE metering and SELFDESTRUCT to ensure "de-facto storage loads" inherent in those opcodes are priced correctly. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2929.md)
OBSERVATION: The GitHub excerpt ends after "COLD_SLOAD_C" and does not contain the values of COLD_ACCOUNT_ACCESS_COST or WARM_STORAGE_READ_COST, nor the accessed_addresses and accessed_storage_keys sets or their initialisation. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2929.md)

## Inferences
INFERENCE: The opcodes that become more expensive on first access are SLOAD, the *CALL opcode family, BALANCE, the EXT* opcode family, and SELFDESTRUCT, per the Simple Summary and Abstract. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2929.md)
INFERENCE: accessed_addresses and accessed_storage_keys are per-transaction sets tracking addresses and storage slots already accessed in the same transaction, because the Abstract says already-accessed addresses and storage slots get a decreased gas cost. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2929.md)

## Unread sources and limitations
UNKNOWN: The exact definition and initialisation of accessed_addresses and accessed_storage_keys could not be established from the fetched excerpts; the eips.ethereum.org excerpt cuts off mid-sentence and the GitHub excerpt does not reach that section. (source: worker fetch result for source 1 and source 2)
UNKNOWN: The values of COLD_ACCOUNT_ACCESS_COST and WARM_STORAGE_READ_COST could not be established from the GitHub excerpt because it ends before the Parameters table completes, though they appear on eips.ethereum.org. (source: worker fetch result for source 2)
UNKNOWN: The complete list of opcodes whose first access becomes more expensive, including SELFDESTRUCT's exact cost treatment, could not be fully established from the excerpts because the Specification sections are truncated in both fetched sources. (source: worker fetch result for source 1 and source 2)

## Sources
https://eips.ethereum.org/EIPS/eip-2929
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2929.md